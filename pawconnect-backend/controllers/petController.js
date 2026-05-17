const Pet = require('../models/Pet');
const asyncHandler = require('../middleware/asyncHandler');

// @route  GET /api/pets
exports.getPets = asyncHandler(async (req, res) => {
  const { species, status, city, urgent, search, sort, page = 1, limit = 12 } = req.query;

  const query = {};

  if (species) query.type = species.toLowerCase();
  if (status) query.status = status.toLowerCase();
  else query.status = { $ne: 'adopted' };
  if (city) query.location = { $regex: city, $options: 'i' };
  if (urgent === 'true') query.urgent = true;
  if (search) {
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { breed: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } },
    ];
  }

  let sortQuery = { createdAt: -1 };
  if (sort === 'urgent') sortQuery = { urgent: -1, createdAt: -1 };
  if (sort === 'name') sortQuery = { name: 1 };

  const skip = (parseInt(page) - 1) * parseInt(limit);
  const total = await Pet.countDocuments(query);
  const pets = await Pet.find(query)
    .populate('owner', 'name shelterName role avatar isApprovedShelter')
    .sort(sortQuery)
    .skip(skip)
    .limit(parseInt(limit));

  res.status(200).json({
    success: true,
    count: pets.length,
    total,
    page: parseInt(page),
    pages: Math.ceil(total / parseInt(limit)),
    data: pets,
  });
});

// @route  GET /api/pets/:id
exports.getPet = asyncHandler(async (req, res) => {
  const pet = await Pet.findById(req.params.id).populate('owner', 'name shelterName role avatar location phone');
  if (!pet) {
    return res.status(404).json({ success: false, message: 'Pet not found' });
  }
  res.status(200).json({ success: true, data: pet });
});

// @route  GET /api/pets/my
exports.getMyPets = asyncHandler(async (req, res) => {
  const pets = await Pet.find({ owner: req.user._id }).sort({ createdAt: -1 });
  res.status(200).json({ success: true, count: pets.length, data: pets });
});

// @route  POST /api/pets
exports.createPet = asyncHandler(async (req, res) => {
  req.body.owner = req.user._id;
  const pet = await Pet.create(req.body);
  res.status(201).json({ success: true, data: pet });
});

// @route  PUT /api/pets/:id
exports.updatePet = asyncHandler(async (req, res) => {
  let pet = await Pet.findById(req.params.id);
  if (!pet) return res.status(404).json({ success: false, message: 'Pet not found' });

  if (pet.owner.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Not authorised to update this listing' });
  }

  pet = await Pet.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  res.status(200).json({ success: true, data: pet });
});

// @route  DELETE /api/pets/:id
exports.deletePet = asyncHandler(async (req, res) => {
  const pet = await Pet.findById(req.params.id);
  if (!pet) return res.status(404).json({ success: false, message: 'Pet not found' });

  if (pet.owner.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Not authorised to delete this listing' });
  }

  await pet.deleteOne();
  res.status(200).json({ success: true, message: 'Pet listing removed' });
});
