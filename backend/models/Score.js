const mongoose = require('mongoose');

const ScoreSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  date: { type: Date, default: Date.now },
  courseName: { type: String, required: true },
  stablefordPoints: { type: Number, required: true },
  grossScore: { type: Number },
  handicap: { type: Number },
  chosenCharity: { type: mongoose.Schema.Types.ObjectId, ref: 'Charity' }
}, { timestamps: true });

module.exports = mongoose.model('Score', ScoreSchema);
