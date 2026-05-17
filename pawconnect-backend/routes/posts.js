const express = require('express');
const router = express.Router();
const {
  getPosts, createPost, deletePost, toggleLike, addComment, deleteComment,
  getSavedPosts, savePost,
} = require('../controllers/postController');
const { protect } = require('../middleware/auth');

router.get('/saved', protect, getSavedPosts);
router.get('/', getPosts);
router.post('/', protect, createPost);
router.delete('/:id', protect, deletePost);
router.put('/:id/like', protect, toggleLike);
router.put('/:id/save', protect, savePost);
router.post('/:id/comments', protect, addComment);
router.delete('/:id/comments/:commentId', protect, deleteComment);

module.exports = router;
