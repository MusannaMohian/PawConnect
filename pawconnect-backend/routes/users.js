const express = require('express');
const router = express.Router();
const {
  getShelters, getUserProfile, toggleFollow,
  getNotifications, markAllRead, markOneRead,
} = require('../controllers/userController');
const { protect } = require('../middleware/auth');

router.get('/shelters', getShelters);
router.get('/notifications/all', protect, getNotifications);
router.put('/notifications/markread', protect, markAllRead);
router.put('/notifications/:id/read', protect, markOneRead);
router.get('/:id', getUserProfile);
router.put('/:id/follow', protect, toggleFollow);

module.exports = router;
