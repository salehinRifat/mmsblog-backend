const express = require('express');
const Interview = require('../models/Interview');
const { protect, adminOnly } = require('../middleware/auth');

const router = express.Router();

// Public — get all interviews
router.get('/', async (req, res) => {
  const interviews = await Interview.find().sort({ order: 1, createdAt: -1 });
  res.json(interviews);
});

// Admin — create
router.post('/', protect, adminOnly, async (req, res) => {
  const { title, channel, videoId, order } = req.body;
  if (!title || !channel || !videoId) return res.status(400).json({ message: 'title, channel and videoId are required' });
  const interview = await Interview.create({ title, channel, videoId, order: order ?? 0 });
  res.status(201).json(interview);
});

// Admin — update
router.put('/:id', protect, adminOnly, async (req, res) => {
  const interview = await Interview.findById(req.params.id);
  if (!interview) return res.status(404).json({ message: 'Not found' });
  const { title, channel, videoId, order } = req.body;
  if (title   !== undefined) interview.title   = title;
  if (channel !== undefined) interview.channel = channel;
  if (videoId !== undefined) interview.videoId = videoId;
  if (order   !== undefined) interview.order   = order;
  await interview.save();
  res.json(interview);
});

// Admin — delete
router.delete('/:id', protect, adminOnly, async (req, res) => {
  await Interview.findByIdAndDelete(req.params.id);
  res.json({ message: 'Deleted' });
});

module.exports = router;
