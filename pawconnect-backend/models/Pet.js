const mongoose = require('mongoose');

const PetSchema = new mongoose.Schema({
  name: { type: String, required: [true, 'Pet name is required'], trim: true },
  type: {
    type: String,
    required: true,
    enum: ['dog', 'cat', 'rabbit', 'bird', 'other'],
    lowercase: true,
  },
  breed: { type: String, default: 'Mixed', trim: true },
  ageMonths: { type: Number, default: 0 },
  ageLabel: { type: String, default: '' }, // e.g. "2 years", "8 months"
  sex: { type: String, enum: ['male', 'female', 'unknown'], default: 'unknown' },
  status: {
    type: String,
    enum: ['available', 'pending', 'adopted'],
    default: 'available',
  },
  urgent: { type: Boolean, default: false },
  description: { type: String, default: '' },
  location: { type: String, default: '' },
  healthInfo: {
    vaccinated: { type: Boolean, default: false },
    neutered: { type: Boolean, default: false },
    dewormed: { type: Boolean, default: false },
    microchipped: { type: Boolean, default: false },
    notes: { type: String, default: '' },
  },
  tags: [{ type: String }],
  images: [{ type: String }],
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  createdAt: { type: Date, default: Date.now },
});

PetSchema.index({ type: 1, status: 1 });
PetSchema.index({ location: 1 });
PetSchema.index({ name: 'text', breed: 'text', description: 'text' });

module.exports = mongoose.model('Pet', PetSchema);
