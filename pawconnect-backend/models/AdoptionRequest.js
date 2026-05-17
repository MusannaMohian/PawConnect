const mongoose = require('mongoose');

const AdoptionRequestSchema = new mongoose.Schema({
  pet: { type: mongoose.Schema.Types.ObjectId, ref: 'Pet', required: true },
  applicant: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  status: {
    type: String,
    enum: ['pending', 'reviewing', 'interview', 'approved', 'rejected', 'withdrawn'],
    default: 'pending',
  },
  // Application details
  fullName: { type: String, required: true },
  phone: { type: String, default: '' },
  livingSituation: { type: String, default: '' },
  petExperience: { type: String, default: '' },
  reason: { type: String, default: '' },
  // History of status changes
  statusHistory: [
    {
      status: String,
      note: String,
      changedAt: { type: Date, default: Date.now },
    },
  ],
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('AdoptionRequest', AdoptionRequestSchema);
