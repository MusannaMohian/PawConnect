const Post = require('../models/Post');
const User = require('../models/User');
const asyncHandler = require('../middleware/asyncHandler');

// @route  GET /api/posts
exports.getPosts = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10 } = req.query;
  const skip = (parseInt(page) - 1) * parseInt(limit);

  const posts = await Post.find()
    .populate('author', 'name avatar role shelterName isApprovedShelter')
    .populate('comments.user', 'name avatar')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(parseInt(limit));

  const total = await Post.countDocuments();

  res.status(200).json({
    success: true,
    count: posts.length,
    total,
    data: posts,
  });
});

// @route  POST /api/posts
exports.createPost = asyncHandler(async (req, res) => {
  const { text, image, tags } = req.body;
  const post = await Post.create({
    author: req.user._id,
    text,
    image: image || '',
    tags: tags || [],
  });

  const populated = await Post.findById(post._id).populate('author', 'name avatar role shelterName');
  res.status(201).json({ success: true, data: populated });
});

// @route  DELETE /api/posts/:id
exports.deletePost = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) return res.status(404).json({ success: false, message: 'Post not found' });

  if (post.author.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Not authorised' });
  }

  await post.deleteOne();
  res.status(200).json({ success: true, message: 'Post removed' });
});

// @route  PUT /api/posts/:id/like
exports.toggleLike = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) return res.status(404).json({ success: false, message: 'Post not found' });

  const userId = req.user._id.toString();
  const alreadyLiked = post.likes.map((id) => id.toString()).includes(userId);

  if (alreadyLiked) {
    post.likes = post.likes.filter((id) => id.toString() !== userId);
  } else {
    post.likes.push(req.user._id);
  }

  await post.save();
  res.status(200).json({ success: true, liked: !alreadyLiked, likesCount: post.likes.length });
});

// @route  POST /api/posts/:id/comments
exports.addComment = asyncHandler(async (req, res) => {
  const { text } = req.body;
  if (!text) return res.status(400).json({ success: false, message: 'Comment text is required' });

  const post = await Post.findById(req.params.id);
  if (!post) return res.status(404).json({ success: false, message: 'Post not found' });

  post.comments.push({ user: req.user._id, text });
  await post.save();

  const updated = await Post.findById(post._id).populate('comments.user', 'name avatar');
  res.status(201).json({ success: true, data: updated.comments });
});

// @route  GET /api/posts/saved
exports.getSavedPosts = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate({
    path: 'savedPosts',
    populate: [
      { path: 'author', select: 'name avatar role shelterName isApprovedShelter' },
      { path: 'comments.user', select: 'name avatar' },
    ],
    options: { sort: { createdAt: -1 } },
  });
  res.status(200).json({ success: true, data: user.savedPosts || [] });
});

// @route  PUT /api/posts/:id/save
exports.savePost = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) return res.status(404).json({ success: false, message: 'Post not found' });

  const user = await User.findById(req.user._id);
  const alreadySaved = user.savedPosts.map((id) => id.toString()).includes(req.params.id);

  if (alreadySaved) {
    user.savedPosts = user.savedPosts.filter((id) => id.toString() !== req.params.id);
  } else {
    user.savedPosts.push(req.params.id);
  }

  await user.save();
  res.status(200).json({ success: true, saved: !alreadySaved });
});

// @route  DELETE /api/posts/:id/comments/:commentId
exports.deleteComment = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) return res.status(404).json({ success: false, message: 'Post not found' });

  const comment = post.comments.id(req.params.commentId);
  if (!comment) return res.status(404).json({ success: false, message: 'Comment not found' });

  if (comment.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Not authorised' });
  }

  comment.deleteOne();
  await post.save();
  res.status(200).json({ success: true, message: 'Comment removed' });
});
