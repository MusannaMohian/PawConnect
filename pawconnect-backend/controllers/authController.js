const User = require('../models/User');
const asyncHandler = require('../middleware/asyncHandler');

// Helper to send token response
const sendTokenResponse = (user, statusCode, res) => {
  const token = user.getSignedJwtToken();
  res.status(statusCode).json({
    success: true,
    token,
    data: {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      location: user.location,
      avatar: user.avatar,
      shelterName: user.shelterName,
      isApprovedShelter: user.isApprovedShelter,
      following: user.following || [],
      followers: user.followers || [],
      savedPosts: user.savedPosts || [],
    },
  });
};

// @route  POST /api/auth/register
exports.register = asyncHandler(async (req, res) => {
  const { name, email, password, role, location, shelterName } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ success: false, message: 'Name, email and password are required' });
  }

  const userRole = ['adopter', 'shelter', 'admin'].includes(role) ? role : 'adopter';

  const user = await User.create({
    name,
    email,
    passwordHash: password,
    role: userRole,
    location: location || '',
    shelterName: shelterName || '',
    isApprovedShelter: userRole === 'shelter' ? false : undefined,
  });

  sendTokenResponse(user, 201, res);
});

// @route  POST /api/auth/login
exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'Email and password are required' });
  }

  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user) {
    return res.status(401).json({ success: false, message: 'Invalid credentials' });
  }

  const isMatch = await user.matchPassword(password);
  if (!isMatch) {
    return res.status(401).json({ success: false, message: 'Invalid credentials' });
  }

  if (user.isBlocked) {
    return res.status(403).json({ success: false, message: 'Account has been blocked' });
  }

  sendTokenResponse(user, 200, res);
});

// @route  GET /api/auth/me
exports.getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id)
    .populate('following', 'name avatar role')
    .populate('savedPosts', '_id');
  res.status(200).json({ success: true, data: user });
});

// @route  PUT /api/auth/updateprofile
exports.updateProfile = asyncHandler(async (req, res) => {
  const { name, location, bio, phone, shelterName, avatar } = req.body;
  const updates = {};
  if (name) updates.name = name;
  if (location !== undefined) updates.location = location;
  if (bio !== undefined) updates.bio = bio;
  if (phone !== undefined) updates.phone = phone;
  if (shelterName !== undefined) updates.shelterName = shelterName;
  if (avatar !== undefined) updates.avatar = avatar;

  const user = await User.findByIdAndUpdate(req.user._id, updates, {
    new: true,
    runValidators: true,
  });

  res.status(200).json({ success: true, data: user });
});

// @route  PUT /api/auth/changepassword
exports.changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+passwordHash');

  const isMatch = await user.matchPassword(currentPassword);
  if (!isMatch) {
    return res.status(400).json({ success: false, message: 'Current password is incorrect' });
  }

  user.passwordHash = newPassword;
  await user.save();

  sendTokenResponse(user, 200, res);
});
