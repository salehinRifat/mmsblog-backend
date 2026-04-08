const express = require('express');
const Comment = require('../models/Comment');
const Post = require('../models/Post');
const { protect, adminOnly } = require('../middleware/auth');

const router = express.Router();

// Get approved comments + their replies for a post
router.get('/post/:postId', async (req, res) => {
  const all = await Comment.find({ post: req.params.postId, approved: true })
    .populate('author', 'name avatar role')
    .sort({ createdAt: -1 });

  const topLevel = all.filter(c => !c.parentComment);
  const replies   = all.filter(c => !!c.parentComment);

  const withReplies = topLevel.map(c => ({
    ...c.toObject(),
    replies: replies
      .filter(r => r.parentComment?.toString() === c._id.toString())
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
      .map(r => r.toObject()),
  }));

  res.json(withReplies);
});

// Add comment or reply (any logged-in user)
router.post('/post/:postId', protect, async (req, res) => {
  const { content, parentComment } = req.body;
  if (!content || content.trim().length === 0)
    return res.status(400).json({ message: 'Comment cannot be empty' });

  const post = await Post.findById(req.params.postId);
  if (!post) return res.status(404).json({ message: 'Post not found' });

  if (parentComment) {
    const parent = await Comment.findById(parentComment);
    if (!parent) return res.status(404).json({ message: 'Parent comment not found' });
  }

  const comment = await Comment.create({
    post: req.params.postId,
    author: req.user._id,
    content: content.trim(),
    parentComment: parentComment || null,
  });
  await comment.populate('author', 'name avatar role');
  res.status(201).json(comment);
});

// Get all comments (admin) - grouped by post, replies nested
router.get('/admin/all', protect, adminOnly, async (req, res) => {
  const all = await Comment.find()
    .populate('author', 'name email role')
    .populate('post', 'title slug')
    .sort({ createdAt: -1 });

  // Separate top-level from replies
  const topLevel = all.filter(c => !c.parentComment);
  const replies   = all.filter(c => !!c.parentComment);

  const withReplies = topLevel.map(c => ({
    ...c.toObject(),
    replies: replies
      .filter(r => r.parentComment?.toString() === c._id.toString())
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
      .map(r => r.toObject()),
  }));

  res.json(withReplies);
});

// Delete comment (admin or comment author)
router.delete('/:id', protect, async (req, res) => {
  const comment = await Comment.findById(req.params.id);
  if (!comment) return res.status(404).json({ message: 'Comment not found' });

  const isOwner = comment.author.toString() === req.user._id.toString();
  const isAdmin = req.user.role === 'admin';
  if (!isOwner && !isAdmin)
    return res.status(403).json({ message: 'Not authorized' });

  // Delete replies too if it's a top-level comment
  if (!comment.parentComment) {
    await Comment.deleteMany({ parentComment: comment._id });
  }
  await comment.deleteOne();
  res.json({ message: 'Comment deleted' });
});

// Toggle approve (admin)
router.patch('/:id/approve', protect, adminOnly, async (req, res) => {
  const comment = await Comment.findById(req.params.id);
  if (!comment) return res.status(404).json({ message: 'Not found' });
  comment.approved = !comment.approved;
  await comment.save();
  res.json(comment);
});

module.exports = router;
