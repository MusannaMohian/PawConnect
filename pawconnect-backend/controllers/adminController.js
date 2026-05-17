const User = require('../models/User');
const Pet = require('../models/Pet');
const AdoptionRequest = require('../models/AdoptionRequest');
const Post = require('../models/Post');
const Report = require('../models/Report');
const Notification = require('../models/Notification');
const asyncHandler = require('../middleware/asyncHandler');

// @route  GET /api/admin/users
exports.getAllUsers = asyncHandler(async (req, res) => {
  const { role, status, page = 1, limit = 20 } = req.query;
  const query = {};
  if (role) query.role = role;
  if (status === 'blocked') query.isBlocked = true;
  if (status === 'active') query.isBlocked = false;

  const users = await User.find(query)
    .select('-passwordHash')
    .sort({ createdAt: -1 })
    .skip((parseInt(page) - 1) * parseInt(limit))
    .limit(parseInt(limit));

  const total = await User.countDocuments(query);
  res.status(200).json({ success: true, total, data: users });
});

// @route  PUT /api/admin/users/:id/block
exports.toggleBlockUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ success: false, message: 'User not found' });
  if (user.role === 'admin') {
    return res.status(400).json({ success: false, message: 'Cannot block an admin account' });
  }
  user.isBlocked = !user.isBlocked;
  await user.save();
  res.status(200).json({ success: true, blocked: user.isBlocked, data: user });
});

// @route  DELETE /api/admin/users/:id
exports.deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ success: false, message: 'User not found' });
  if (user.role === 'admin') return res.status(400).json({ success: false, message: 'Cannot delete admin account' });
  await user.deleteOne();
  res.status(200).json({ success: true, message: 'User deleted' });
});

// @route  PUT /api/admin/users/:id/verify-shelter
exports.verifyShelter = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ success: false, message: 'User not found' });
  if (user.role !== 'shelter') {
    return res.status(400).json({ success: false, message: 'User is not a shelter account' });
  }
  user.isApprovedShelter = true;
  await user.save();
  await Notification.create({
    user: user._id,
    type: 'system',
    title: 'Shelter Verified ✓',
    message: 'Your shelter account has been verified by PawConnect admin. You can now post pet listings.',
  });
  res.status(200).json({ success: true, data: user });
});

// @route  GET /api/admin/reports  (supports ?status=open|resolved|dismissed|all)
exports.getReports = asyncHandler(async (req, res) => {
  const { status = 'open' } = req.query;
  const query = status === 'all' ? {} : { status };
  const reports = await Report.find(query)
    .populate('reporter', 'name email')
    .sort({ createdAt: -1 });
  res.status(200).json({ success: true, count: reports.length, data: reports });
});

// @route  PUT /api/admin/reports/:id
exports.resolveReport = asyncHandler(async (req, res) => {
  const { action } = req.body;
  const report = await Report.findById(req.params.id);
  if (!report) return res.status(404).json({ success: false, message: 'Report not found' });
  report.status = action === 'dismiss' ? 'dismissed' : 'resolved';
  report.resolvedBy = req.user._id;
  await report.save();
  res.status(200).json({ success: true, data: report });
});

// @route  DELETE /api/admin/posts/:id
exports.deletePost = asyncHandler(async (req, res) => {
  const post = await Post.findByIdAndDelete(req.params.id);
  if (!post) return res.status(404).json({ success: false, message: 'Post not found' });
  res.status(200).json({ success: true, message: 'Post deleted by admin' });
});

// @route  GET /api/admin/pets
exports.getAllPets = asyncHandler(async (req, res) => {
  const { type, status, page = 1, limit = 50 } = req.query;
  const query = {};
  if (type) query.type = type;
  if (status) query.status = status;

  const pets = await Pet.find(query)
    .populate('owner', 'name shelterName role')
    .sort({ createdAt: -1 })
    .skip((parseInt(page) - 1) * parseInt(limit))
    .limit(parseInt(limit));

  const total = await Pet.countDocuments(query);
  res.status(200).json({ success: true, total, data: pets });
});

// @route  DELETE /api/admin/pets/:id
exports.deletePet = asyncHandler(async (req, res) => {
  const pet = await Pet.findByIdAndDelete(req.params.id);
  if (!pet) return res.status(404).json({ success: false, message: 'Pet not found' });
  res.status(200).json({ success: true, message: 'Pet removed' });
});

// @route  PUT /api/admin/pets/:id/status
exports.updatePetStatus = asyncHandler(async (req, res) => {
  const { status, urgent } = req.body;
  const updates = {};
  if (status) updates.status = status;
  if (urgent !== undefined) updates.urgent = urgent;
  const pet = await Pet.findByIdAndUpdate(req.params.id, updates, { new: true })
    .populate('owner', 'name shelterName');
  if (!pet) return res.status(404).json({ success: false, message: 'Pet not found' });
  res.status(200).json({ success: true, data: pet });
});

// @route  GET /api/admin/adoptions
exports.getAdoptions = asyncHandler(async (req, res) => {
  const { status, page = 1, limit = 50 } = req.query;
  const query = {};
  if (status) query.status = status;

  const adoptions = await AdoptionRequest.find(query)
    .populate('pet', 'name type breed ageLabel')
    .populate('applicant', 'name email')
    .populate('owner', 'name shelterName')
    .sort({ createdAt: -1 })
    .skip((parseInt(page) - 1) * parseInt(limit))
    .limit(parseInt(limit));

  const total = await AdoptionRequest.countDocuments(query);
  res.status(200).json({ success: true, total, data: adoptions });
});

// @route  PUT /api/admin/adoptions/:id/status
exports.updateAdoptionStatus = asyncHandler(async (req, res) => {
  const { status, note } = req.body;
  const valid = ['pending', 'reviewing', 'interview', 'approved', 'rejected', 'withdrawn'];
  if (!valid.includes(status)) {
    return res.status(400).json({ success: false, message: 'Invalid status value' });
  }
  const adoption = await AdoptionRequest.findById(req.params.id);
  if (!adoption) return res.status(404).json({ success: false, message: 'Adoption request not found' });

  adoption.statusHistory.push({ status: adoption.status, note: note || '', changedAt: new Date() });
  adoption.status = status;
  await adoption.save();

  if (status === 'approved' || status === 'rejected') {
    await Notification.create({
      user: adoption.applicant,
      type: 'system',
      title: status === 'approved' ? '🎉 Adoption Approved!' : 'Adoption Update',
      message: status === 'approved'
        ? `Your adoption application has been approved! Please contact the shelter.`
        : `Your adoption application status has been updated to: ${status}.`,
    });
  }

  res.status(200).json({ success: true, data: adoption });
});

// @route  GET /api/admin/analytics
exports.getAnalytics = asyncHandler(async (req, res) => {
  const [
    totalUsers,
    totalPets,
    totalAdoptions,
    pendingApplications,
    totalShelters,
    pendingShelters,
    openReports,
    recentUsers,
    recentAdoptions,
  ] = await Promise.all([
    User.countDocuments(),
    Pet.countDocuments(),
    AdoptionRequest.countDocuments({ status: 'approved' }),
    AdoptionRequest.countDocuments({ status: { $in: ['pending', 'reviewing', 'interview'] } }),
    User.countDocuments({ role: 'shelter' }),
    User.countDocuments({ role: 'shelter', isApprovedShelter: false }),
    Report.countDocuments({ status: 'open' }),
    User.find().sort({ createdAt: -1 }).limit(5).select('name role createdAt isBlocked isApprovedShelter'),
    AdoptionRequest.find().sort({ createdAt: -1 }).limit(5)
      .populate('pet', 'name type')
      .populate('applicant', 'name')
      .select('status createdAt fullName pet applicant'),
  ]);

  const petBreakdown = await Pet.aggregate([
    { $group: { _id: '$type', count: { $sum: 1 } } },
  ]);

  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 7);
  const weeklyAdoptions = await AdoptionRequest.aggregate([
    { $match: { status: 'approved', createdAt: { $gte: weekAgo } } },
    { $group: { _id: { $dayOfWeek: '$createdAt' }, count: { $sum: 1 } } },
    { $sort: { _id: 1 } },
  ]);

  res.status(200).json({
    success: true,
    data: {
      totalUsers, totalPets, totalAdoptions, pendingApplications,
      totalShelters, pendingShelters, openReports,
      recentUsers, recentAdoptions, petBreakdown, weeklyAdoptions,
    },
  });
});

// @route  POST /api/admin/announcements
exports.sendAnnouncement = asyncHandler(async (req, res) => {
  const { title, message } = req.body;
  if (!title || !message) {
    return res.status(400).json({ success: false, message: 'Title and message are required' });
  }
  const users = await User.find({ isBlocked: false }).select('_id');
  const notifications = users.map((u) => ({ user: u._id, type: 'system', title, message }));
  await Notification.insertMany(notifications);
  res.status(200).json({ success: true, message: `Announcement sent to ${notifications.length} users` });
});
