const User = require('../models/User');
const Notification = require('../models/Notification');
const asyncHandler = require('../middleware/asyncHandler');

// @route  GET /api/users/shelters
exports.getShelters = asyncHandler(async (req, res) => {
  const shelters = await User.find({ role: 'shelter' }).select(
    'name shelterName avatar location isApprovedShelter followers'
  );
  res.status(200).json({ success: true, data: shelters });
});

// @route  GET /api/users/:id
exports.getUserProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).select('-passwordHash');
  if (!user) return res.status(404).json({ success: false, message: 'User not found' });
  res.status(200).json({ success: true, data: user });
});

// @route  PUT /api/users/:id/follow
exports.toggleFollow = asyncHandler(async (req, res) => {
  if (req.params.id === req.user._id.toString()) {
    return res.status(400).json({ success: false, message: 'Cannot follow yourself' });
  }

  const target = await User.findById(req.params.id);
  if (!target) return res.status(404).json({ success: false, message: 'User not found' });

  const currentUser = await User.findById(req.user._id);
  const isFollowing = currentUser.following.map((id) => id.toString()).includes(req.params.id);

  if (isFollowing) {
    currentUser.following = currentUser.following.filter((id) => id.toString() !== req.params.id);
    target.followers = target.followers.filter((id) => id.toString() !== req.user._id.toString());
  } else {
    currentUser.following.push(req.params.id);
    target.followers.push(req.user._id);

    await Notification.create({
      user: target._id,
      type: 'new_follower',
      title: 'New Follower',
      message: `${currentUser.name} started following you`,
    });
  }

  await currentUser.save();
  await target.save();

  res.status(200).json({ success: true, following: !isFollowing });
});

// @route  GET /api/users/notifications/all
exports.getNotifications = asyncHandler(async (req, res) => {
  const notifications = await Notification.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .limit(50);
  res.status(200).json({ success: true, data: notifications });
});

// @route  PUT /api/users/notifications/markread
exports.markAllRead = asyncHandler(async (req, res) => {
  await Notification.updateMany({ user: req.user._id, read: false }, { read: true });
  res.status(200).json({ success: true, message: 'All notifications marked as read' });
});

// @route  PUT /api/users/notifications/:id/read
exports.markOneRead = asyncHandler(async (req, res) => {
  await Notification.findByIdAndUpdate(req.params.id, { read: true });
  res.status(200).json({ success: true, message: 'Notification marked as read' });
});
