const mongoose = require('mongoose');

const onboardingTaskSchema = new mongoose.Schema(
  {
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    assignedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    title: {
      type: String,
      required: [true, 'Task title is required'],
      trim: true,
    },
    description: {
      type: String,
      default: '',
      trim: true,
    },
    category: {
      type: String,
      enum: ['General', 'Technical', 'HR Policy', 'Compliance', 'Learning'],
      default: 'General',
    },
    status: {
      type: String,
      enum: ['PENDING', 'IN_PROGRESS', 'COMPLETED'],
      default: 'PENDING',
      index: true,
    },
    dueDate: {
      type: Date,
      required: true,
      index: true,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

onboardingTaskSchema.virtual('isOverdue').get(function isOverdue() {
  return this.status !== 'COMPLETED' && new Date(this.dueDate) < new Date();
});

onboardingTaskSchema.set('toJSON', { virtuals: true });
onboardingTaskSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('OnboardingTask', onboardingTaskSchema);
