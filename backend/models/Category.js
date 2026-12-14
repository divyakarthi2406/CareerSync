const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 50,
    },
    nameKey: {
      type: String,
      required: true,
      unique: true,
      select: false,
    },
    color: {
      type: String,
      required: true,
      match: /^#[0-9a-fA-F]{6}$/,
      default: '#8b75db',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Category', categorySchema);
