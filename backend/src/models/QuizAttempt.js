const mongoose = require('mongoose');

const quizAttemptSchema = new mongoose.Schema(
  {
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    sourceTitle: {
      type: String,
      required: true,
    },
    questions: [
      {
        question: String,
        options: [String],
        correctAnswer: String,
        userAnswer: String,
        sourceCitation: String,
      },
    ],
    score: {
      type: Number,
      default: 0,
    },
    total: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('QuizAttempt', quizAttemptSchema);
