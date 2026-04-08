const express = require('express');
const GalleryImage = require('../models/GalleryImage');
const { protect, adminOnly } = require('../middleware/auth');
const { cloudinary, galleryUpload } = require('../middleware/cloudinaryUpload');

const router = express.Router();

// Public gallery list
router.get('/', async (req, res) => {
  const images = await GalleryImage.find()
    .sort({ order: 1, createdAt: -1 })
    .select('title image order createdAt');
  res.json(images);
});

// Add gallery image (admin)
router.post('/', protect, adminOnly, galleryUpload.single('image'), async (req, res) => {
  const { title, order } = req.body;
  if (!title || !title.trim()) {
    return res.status(400).json({ message: 'Title is required' });
  }
  if (!req.file) {
    return res.status(400).json({ message: 'Image file is required' });
  }

  const image = await GalleryImage.create({
    title:        title.trim(),
    image:        req.file.path,
    cloudinaryId: req.file.filename,
    order:        Number.isNaN(Number(order)) ? 0 : Number(order),
    uploadedBy:   req.user._id,
  });

  res.status(201).json(image);
});

// Update gallery image title/order/image (admin)
router.put('/:id', protect, adminOnly, galleryUpload.single('image'), async (req, res) => {
  const image = await GalleryImage.findById(req.params.id);
  if (!image) return res.status(404).json({ message: 'Gallery image not found' });

  const { title, order } = req.body;
  if (title !== undefined) {
    if (!title.trim()) return res.status(400).json({ message: 'Title cannot be empty' });
    image.title = title.trim();
  }
  if (order !== undefined) {
    image.order = Number.isNaN(Number(order)) ? image.order : Number(order);
  }
  if (req.file) {
    // Delete old image from Cloudinary
    if (image.cloudinaryId) {
      await cloudinary.uploader.destroy(image.cloudinaryId).catch(() => {});
    }
    image.image        = req.file.path;
    image.cloudinaryId = req.file.filename;
  }

  await image.save();
  res.json(image);
});

// Delete gallery image (admin)
router.delete('/:id', protect, adminOnly, async (req, res) => {
  const image = await GalleryImage.findByIdAndDelete(req.params.id);
  if (!image) return res.status(404).json({ message: 'Gallery image not found' });

  // Delete from Cloudinary
  if (image.cloudinaryId) {
    await cloudinary.uploader.destroy(image.cloudinaryId).catch(() => {});
  }

  res.json({ message: 'Gallery image deleted' });
});

module.exports = router;
