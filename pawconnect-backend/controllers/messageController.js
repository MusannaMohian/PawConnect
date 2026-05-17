const Message = require('../models/Message');
const asyncHandler = require('../middleware/asyncHandler');

// Build a consistent conversationId from two user IDs
const buildConvId = (id1, id2) => [id1, id2].sort().join('_');

// @route  GET /api/messages/conversations
exports.getConversations = asyncHandler(async (req, res) => {
  const userId = req.user._id.toString();

  // Get all messages involving this user, pick the latest per conversation
  const messages = await Message.find({
    $or: [{ sender: req.user._id }, { receiver: req.user._id }],
  })
    .sort({ createdAt: -1 })
    .populate('sender', 'name avatar role shelterName')
    .populate('receiver', 'name avatar role shelterName');

  // Deduplicate by conversationId, keep latest
  const seen = new Map();
  for (const msg of messages) {
    if (!seen.has(msg.conversationId)) seen.set(msg.conversationId, msg);
  }

  // Build conversation list
  const conversations = [];
  for (const [convId, msg] of seen) {
    const other = msg.sender._id.toString() === userId ? msg.receiver : msg.sender;
    const unreadCount = await Message.countDocuments({
      conversationId: convId,
      receiver: req.user._id,
      read: false,
    });
    conversations.push({
      conversationId: convId,
      other,
      lastMessage: msg.text,
      lastTime: msg.createdAt,
      unread: unreadCount,
    });
  }

  res.status(200).json({ success: true, data: conversations });
});

// @route  GET /api/messages/:conversationId
exports.getMessages = asyncHandler(async (req, res) => {
  const messages = await Message.find({ conversationId: req.params.conversationId })
    .populate('sender', 'name avatar role')
    .populate({
      path: 'adoptionRef',
      select: 'fullName phone livingSituation petExperience reason status pet createdAt',
      populate: { path: 'pet', select: 'name type breed' },
    })
    .sort({ createdAt: 1 });

  // Mark all as read
  await Message.updateMany(
    { conversationId: req.params.conversationId, receiver: req.user._id, read: false },
    { read: true }
  );

  res.status(200).json({ success: true, data: messages });
});

// @route  POST /api/messages
exports.sendMessage = asyncHandler(async (req, res) => {
  const { receiverId, text, adoptionRef } = req.body;
  if (!receiverId || !text) {
    return res.status(400).json({ success: false, message: 'Receiver and text are required' });
  }

  const convId = buildConvId(req.user._id.toString(), receiverId);

  const message = await Message.create({
    conversationId: convId,
    sender: req.user._id,
    receiver: receiverId,
    text,
    adoptionRef: adoptionRef || null,
  });

  const populated = await Message.findById(message._id).populate('sender', 'name avatar role');
  res.status(201).json({ success: true, data: populated });
});

// @route  DELETE /api/messages/:conversationId
exports.deleteConversation = asyncHandler(async (req, res) => {
  await Message.deleteMany({ conversationId: req.params.conversationId });
  res.status(200).json({ success: true, message: 'Conversation deleted' });
});

module.exports.buildConvId = buildConvId;
