const mongoose = require('mongoose');
const EventSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String },
  date: { type: String }, // store as YYYY-MM-DD
  time: { type: String }, // store as string like "10:00 AM"
  location: { type: String },
  createdBy: { type: String, required: true }, // email or name
  role: { type: String, enum: ['admin','club'], required: true },
}, { timestamps: true });

module.exports = mongoose.model('Event', EventSchema);
