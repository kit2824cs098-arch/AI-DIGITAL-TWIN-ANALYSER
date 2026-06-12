const mongoose = require('mongoose');

const activitySchema = new mongoose.Schema({
  userId: { type: String, required: true },
  date: { type: String, required: true },
  plannedHours: { type: Number, required: true },
  actualHours: { type: Number, required: true },
  completedTasks: { type: Number, default: 0 },
  distractions: { type: String, default: '' },
}, { timestamps: true });

module.exports = mongoose.model('Activity', activitySchema);
