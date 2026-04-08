const mongoose = require('mongoose');

const galleryImageSchema = new mongoose.Schema(
  {
    title:       { type: String, required: true, trim: true, maxlength: 140 },
    image:       { type: String, required: true },
    cloudinaryId: { type: String, default: '' },
    order:       { type: Number, default: 0 },
    uploadedBy:  { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('GalleryImage', galleryImageSchema);
