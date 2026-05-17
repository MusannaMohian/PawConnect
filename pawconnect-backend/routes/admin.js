const express = require('express');
const router = express.Router();
const {
  getAllUsers, toggleBlockUser, verifyShelter, deleteUser,
  getReports, resolveReport,
  deletePost,
  getAllPets, deletePet, updatePetStatus,
  getAdoptions, updateAdoptionStatus,
  getAnalytics, sendAnnouncement,
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect, authorize('admin'));

// Users
router.get('/users', getAllUsers);
router.put('/users/:id/block', toggleBlockUser);
router.put('/users/:id/verify-shelter', verifyShelter);
router.delete('/users/:id', deleteUser);

// Reports
router.get('/reports', getReports);
router.put('/reports/:id', resolveReport);

// Posts
router.delete('/posts/:id', deletePost);

// Pets
router.get('/pets', getAllPets);
router.delete('/pets/:id', deletePet);
router.put('/pets/:id/status', updatePetStatus);

// Adoptions
router.get('/adoptions', getAdoptions);
router.put('/adoptions/:id/status', updateAdoptionStatus);

// Analytics & Announcements
router.get('/analytics', getAnalytics);
router.post('/announcements', sendAnnouncement);

module.exports = router;
