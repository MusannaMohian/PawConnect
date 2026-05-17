const express = require('express');
const router = express.Router();
const {
  submitApplication, getMyApplications, getReceivedApplications,
  getAdoption, updateStatus, withdrawApplication,
} = require('../controllers/adoptionController');
const { protect, authorize } = require('../middleware/auth');

router.post('/', protect, submitApplication);
router.get('/mine', protect, getMyApplications);
router.get('/received', protect, authorize('shelter', 'admin'), getReceivedApplications);
router.get('/:id', protect, getAdoption);
router.put('/:id/status', protect, authorize('shelter', 'admin'), updateStatus);
router.put('/:id/withdraw', protect, withdrawApplication);

module.exports = router;
