const express = require('express');
const router = express.Router();
const {
  getConversations, getMessages, sendMessage, deleteConversation,
} = require('../controllers/messageController');
const { protect } = require('../middleware/auth');

router.get('/conversations', protect, getConversations);
router.get('/:conversationId', protect, getMessages);
router.post('/', protect, sendMessage);
router.delete('/:conversationId', protect, deleteConversation);

module.exports = router;
