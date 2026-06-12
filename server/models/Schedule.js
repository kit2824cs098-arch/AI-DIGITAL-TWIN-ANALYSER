const mongoose = require('mongoose');

const scheduleSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  title: { type: String, required: true },
  time: { type: String, required: true },
  isCompleted: { type: Boolean, default: false },
  isChallenge: { type: Boolean, default: false }
}, { timestamps: true });

module.exports = mongoose.model('Schedule', scheduleSchema);
