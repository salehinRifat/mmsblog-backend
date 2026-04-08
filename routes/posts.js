const express = require('express');
const Post = require('../models/Post');
const Comment = require('../models/Comment');
const { protect, adminOnly } = require('../middleware/auth');
const { postsUpload } = require('../middleware/cloudinaryUpload');

const router = express.Router();

// Get all published posts (with pagination)
router.get('/', async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 9;
  const tag = req.query.tag;
  const search = req.query.search;

  const filter = {};
  if (tag) filter.tags = tag;
  if (search) filter.$or = [
    { title: { $regex: search, $options: 'i' } },
    { excerpt: { $regex: search, $options: 'i' } },
  ];

  const total = await Post.countDocuments(filter);
  const posts = await Post.find(filter)
    .populate('author', 'name avatar')
    .populate('commentCount')
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit);

  res.json({ posts, total, page, pages: Math.ceil(total / limit) });
});

// Get recent posts for home
router.get('/recent', async (req, res) => {
  const posts = await Post.find({})
    .populate('author', 'name avatar')
    .populate('commentCount')
    .sort({ createdAt: -1 })
    .limit(6);
  res.json(posts);
});

// Get single post by slug
router.get('/:slug', async (req, res) => {
  const post = await Post.findOneAndUpdate(
    { slug: req.params.slug },
    { $inc: { viewCount: 1 } },
    { returnDocument: 'after' }
  ).populate('author', 'name avatar');
  if (!post) return res.status(404).json({ message: 'Post not found' });
  res.json(post);
});

// Toggle like
router.post('/:id/like', protect, async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) return res.status(404).json({ message: 'Post not found' });

  const idx = post.likes.indexOf(req.user._id);
  if (idx === -1) post.likes.push(req.user._id);
  else post.likes.splice(idx, 1);

  await post.save();
  res.json({ likes: post.likes.length, liked: idx === -1 });
});

// ---- Admin routes ----

// Get all posts (admin)
router.get('/admin/all', protect, adminOnly, async (req, res) => {
  const posts = await Post.find()
    .populate('author', 'name')
    .populate('commentCount')
    .sort({ createdAt: -1 })
    .select('-content');
  res.json(posts);
});

// Get single post by ID (admin — includes drafts)
router.get('/admin/:id', protect, adminOnly, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found' });
    res.json(post);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Create post (admin)
router.post('/', protect, adminOnly, postsUpload.single('coverImage'), async (req, res) => {
  const { title, content, tags } = req.body;
  const coverImage = req.file ? req.file.path : '';
  const post = await Post.create({
    title,
    content,
    tags: tags ? tags.split(',').map((t) => t.trim()) : [],
    coverImage,
    author: req.user._id,
  });
  res.status(201).json(post);
});

// Update post (admin)
router.put('/:id', protect, adminOnly, postsUpload.single('coverImage'), async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) return res.status(404).json({ message: 'Post not found' });

  const { title, content, tags } = req.body;
  if (title !== undefined) post.title = title;
  if (content !== undefined) post.content = content;
  if (tags !== undefined) post.tags = tags ? tags.split(',').map((t) => t.trim()).filter(Boolean) : [];
  if (req.file) post.coverImage = req.file.path;

  await post.save();
  res.json(post);
});

// Delete post (admin)
router.delete('/:id', protect, adminOnly, async (req, res) => {
  const post = await Post.findByIdAndDelete(req.params.id);
  if (!post) return res.status(404).json({ message: 'Post not found' });
  await Comment.deleteMany({ post: req.params.id });
  res.json({ message: 'Post deleted' });
});

// Upload image for editor
router.post('/upload/image', protect, adminOnly, postsUpload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'No file uploaded' });
  res.json({ url: req.file.path });
});

module.exports = router;
