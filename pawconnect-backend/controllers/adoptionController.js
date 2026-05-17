const AdoptionRequest = require('../models/AdoptionRequest');
const Pet = require('../models/Pet');
const Notification = require('../models/Notification');
const Message = require('../models/Message');
const asyncHandler = require('../middleware/asyncHandler');

const buildConvId = (a, b) => [a, b].sort().join('_');

// @route  POST /api/adoptions
exports.submitApplication = asyncHandler(async (req, res) => {
  const { petId, fullName, phone, livingSituation, petExperience, reason } = req.body;

  const pet = await Pet.findById(petId).populate('owner');
  if (!pet) return res.status(404).json({ success: false, message: 'Pet not found' });
  if (pet.status !== 'available') {
    return res.status(400).json({ success: false, message: 'This pet is no longer available' });
  }

  // Prevent duplicate applications
  const existing = await AdoptionRequest.findOne({
    pet: petId,
    applicant: req.user._id,
    status: { $nin: ['rejected', 'withdrawn'] },
  });
  if (existing) {
    return res.status(400).json({ success: false, message: 'You have already applied for this pet' });
  }

  const adoption = await AdoptionRequest.create({
    pet: petId,
    applicant: req.user._id,
    owner: pet.owner._id,
    fullName,
    phone,
    livingSituation,
    petExperience,
    reason,
    statusHistory: [{ status: 'pending', note: 'Application submitted' }],
  });

  // Update pet status to pending
  await Pet.findByIdAndUpdate(petId, { status: 'pending' });

  // Notify the shelter/owner
  await Notification.create({
    user: pet.owner._id,
    type: 'adoption_update',
    title: 'New Adoption Application',
    message: `${req.user.name} has applied to adopt ${pet.name}`,
    link: `/adoptions/${adoption._id}`,
  });

  // Send application as a message to the owner so it appears in their inbox
  const convId = buildConvId(req.user._id.toString(), pet.owner._id.toString());
  const livingLabels = {
    apartment: 'Apartment',
    house_no_yard: 'House (no yard)',
    house_with_yard: 'House with yard',
    farm: 'Farm / rural property',
  };
  const expLabels = {
    none: 'No prior experience',
    some: 'Some experience',
    experienced: 'Experienced owner',
    professional: 'Professional / breeder',
  };
  const appText = [
    `📋 New Adoption Application — ${pet.name}`,
    ``,
    `Applicant: ${fullName}`,
    `Phone: ${phone || 'Not provided'}`,
    `Living Situation: ${livingLabels[livingSituation] || livingSituation || 'Not specified'}`,
    `Pet Experience: ${expLabels[petExperience] || petExperience || 'Not specified'}`,
    ``,
    `Reason for adopting:`,
    reason || 'No reason provided.',
  ].join('\n');

  await Message.create({
    conversationId: convId,
    sender: req.user._id,
    receiver: pet.owner._id,
    text: appText,
    adoptionRef: adoption._id,
  });

  res.status(201).json({ success: true, data: adoption });
});

// @route  GET /api/adoptions/mine
exports.getMyApplications = asyncHandler(async (req, res) => {
  const adoptions = await AdoptionRequest.find({ applicant: req.user._id })
    .populate('pet', 'name type breed ageLabel location status')
    .populate('owner', 'name shelterName role avatar')
    .sort({ createdAt: -1 });

  res.status(200).json({ success: true, count: adoptions.length, data: adoptions });
});

// @route  GET /api/adoptions/received
exports.getReceivedApplications = asyncHandler(async (req, res) => {
  const adoptions = await AdoptionRequest.find({ owner: req.user._id })
    .populate('pet', 'name type breed ageLabel location')
    .populate('applicant', 'name email avatar location')
    .sort({ createdAt: -1 });

  res.status(200).json({ success: true, count: adoptions.length, data: adoptions });
});

// @route  GET /api/adoptions/:id
exports.getAdoption = asyncHandler(async (req, res) => {
  const adoption = await AdoptionRequest.findById(req.params.id)
    .populate('pet')
    .populate('applicant', 'name email avatar location phone')
    .populate('owner', 'name shelterName avatar');

  if (!adoption) return res.status(404).json({ success: false, message: 'Application not found' });

  // Only the applicant, owner, or admin can view
  const userId = req.user._id.toString();
  if (adoption.applicant._id.toString() !== userId &&
      adoption.owner._id.toString() !== userId &&
      req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Not authorised' });
  }

  res.status(200).json({ success: true, data: adoption });
});

// @route  PUT /api/adoptions/:id/status
exports.updateStatus = asyncHandler(async (req, res) => {
  const { status, note } = req.body;
  const adoption = await AdoptionRequest.findById(req.params.id).populate('pet');
  if (!adoption) return res.status(404).json({ success: false, message: 'Application not found' });

  if (adoption.owner.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Not authorised' });
  }

  adoption.status = status;
  adoption.statusHistory.push({ status, note: note || '' });
  await adoption.save();

  // Update pet status based on adoption outcome
  if (status === 'approved') {
    await Pet.findByIdAndUpdate(adoption.pet._id, { status: 'adopted' });
  } else if (status === 'rejected') {
    await Pet.findByIdAndUpdate(adoption.pet._id, { status: 'available' });
  }

  // Notify the applicant
  await Notification.create({
    user: adoption.applicant,
    type: 'adoption_update',
    title: 'Adoption Application Update',
    message: `Your application for ${adoption.pet.name} has been updated to: ${status}`,
  });

  res.status(200).json({ success: true, data: adoption });
});

// @route  PUT /api/adoptions/:id/withdraw
exports.withdrawApplication = asyncHandler(async (req, res) => {
  const adoption = await AdoptionRequest.findById(req.params.id);
  if (!adoption) return res.status(404).json({ success: false, message: 'Application not found' });
  if (adoption.applicant.toString() !== req.user._id.toString()) {
    return res.status(403).json({ success: false, message: 'Not authorised' });
  }

  adoption.status = 'withdrawn';
  adoption.statusHistory.push({ status: 'withdrawn', note: 'Withdrawn by applicant' });
  await adoption.save();

  // Make pet available again if no other active applications
  const otherActive = await AdoptionRequest.findOne({
    pet: adoption.pet,
    status: { $nin: ['rejected', 'withdrawn'] },
    _id: { $ne: adoption._id },
  });
  if (!otherActive) {
    await Pet.findByIdAndUpdate(adoption.pet, { status: 'available' });
  }

  res.status(200).json({ success: true, data: adoption });
});
