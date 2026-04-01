const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true }, 
  role: { type: String, default: 'user', enum: ['user', 'admin'] },
  subscription: {
    status: { type: String, default: 'inactive', enum: ['active', 'inactive', 'cancelled'] },
    plan: { type: String, enum: ['monthly', 'yearly', 'none'], default: 'none' },
    validUntil: { type: Date },
    stripeCustomerId: { type: String }
  },
  supportedCharity: { type: mongoose.Schema.Types.ObjectId, ref: 'Charity' },
  customCharityPercentage: { type: Number, default: 10, min: 10, max: 100 },
  handicap: { type: Number, default: 0 },
  winnings: [{
    draw: { type: mongoose.Schema.Types.ObjectId, ref: 'Draw' },
    amount: Number,
    dateWon: { type: Date, default: Date.now },
    proofStatus: { type: String, enum: ['pending', 'verified', 'rejected'], default: 'pending' },
    proofUrl: String
  }]
}, { timestamps: true });

module.exports = mongoose.model('User', UserSchema);
