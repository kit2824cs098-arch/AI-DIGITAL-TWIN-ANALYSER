const mongoose = require('mongoose');

const quizAttemptSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  quizType: { type: String, required: true },
  score: { type: Number, required: true },
  totalQuestions: { type: Number, required: true },
  weakness: { type: String, default: 'None identified.' },
  improvementPlan: { type: String, default: 'Keep practicing!' },
}, { timestamps: true });

module.exports = mongoose.model('QuizAttempt', quizAttemptSchema);
