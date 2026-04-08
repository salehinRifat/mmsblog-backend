const mongoose = require('mongoose');

const interviewSchema = new mongoose.Schema(
  {
    title:   { type: String, required: true, trim: true },
    channel: { type: String, required: true, trim: true },
    videoId: { type: String, required: true, trim: true },
    order:   { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Interview', interviewSchema);
