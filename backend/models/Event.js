const mongoose = require('mongoose');

const EventSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, required: true },
  date: { type: Date, required: true },
  location: { type: String },
  charity: { type: mongoose.Schema.Types.ObjectId, ref: 'Charity' },
  imageUrl: { type: String }
}, { timestamps: true });

module.exports = mongoose.model('Event', EventSchema);
