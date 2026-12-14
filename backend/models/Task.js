const mongoose = require('mongoose');
const { priorities, statuses } = require('./taskOptions');

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 2000,
    },
    category: {
      type: String,
      required: true,
      default: 'Other',
    },
    priority: {
      type: String,
      enum: priorities,
      default: 'Medium',
    },
    status: {
      type: String,
      enum: statuses,
      default: 'Pending',
    },
    completedAt: {
      type: Date,
      default: null,
    },
    dueDate: {
      type: Date,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Task', taskSchema);
