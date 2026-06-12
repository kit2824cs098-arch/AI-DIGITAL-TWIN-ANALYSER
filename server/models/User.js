const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  userId: { type: String, required: true, unique: true },
  passwordHash: { type: String, default: null }, // null for Google-auth users
  name: { type: String, default: 'Student' },
  context: { type: String, default: 'Normal Day' }, 
  aiPersona: { type: String, default: 'Supportive Mentor' }, 
  points: { type: Number, default: 0 },
  currentStreak: { type: Number, default: 0 },
  highestStreak: { type: Number, default: 0 },
  studyHabits: { type: String, default: 'Morning' },
  sleepPattern: { type: String, default: 'Optimized 7h' },
  lastLoggedDate: { type: String, default: null },
  githubUsername: { type: String, default: '' },
  codeforcesUsername: { type: String, default: '' },
  leetcodeUsername: { type: String, default: '' },
  codechefUsername: { type: String, default: '' },
  hackerrankUsername: { type: String, default: '' },
  atcoderUsername: { type: String, default: '' },
  totalSolved: { type: Number, default: 0 },
  weakTopics: { type: [String], default: [] },
  quizLevel: { type: String, default: 'Beginner' }
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);
