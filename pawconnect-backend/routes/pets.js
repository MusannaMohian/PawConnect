const express = require('express');
const router = express.Router();
const {
  getPets, getPet, getMyPets, createPet, updatePet, deletePet,
} = require('../controllers/petController');
const { protect, authorize } = require('../middleware/auth');

router.get('/', getPets);
router.get('/my', protect, getMyPets);
router.get('/:id', getPet);
router.post('/', protect, authorize('shelter', 'admin'), createPet);
router.put('/:id', protect, updatePet);
router.delete('/:id', protect, deletePet);

module.exports = router;
