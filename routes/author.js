const express = require('express');
const Author = require('../models/Author');
const { protect, adminOnly } = require('../middleware/auth');
const { authorUpload } = require('../middleware/cloudinaryUpload');

const router = express.Router();

// Get author profile
router.get('/', async (req, res) => {
  let author = await Author.findOne();
  if (!author) {
    author = await Author.create({
      name: 'Blog Author',
      bio: 'Welcome to my blog. I write about technology, life, and everything in between.',
      tagline: 'Writer • Developer • Thinker',
    });
  }
  res.json(author);
});

// Update author profile (admin)
router.put('/', protect, adminOnly, authorUpload.single('avatar'), async (req, res) => {
  let author = await Author.findOne();
  if (!author) author = new Author({});

  const { name, bio, tagline, facebook, youtube, linkedin } = req.body;
  if (name) author.name = name;
  if (bio !== undefined) author.bio = bio;
  if (tagline !== undefined) author.tagline = tagline;
  if (req.file) author.avatar = req.file.path;

  author.social = {
    facebook: facebook || '',
    youtube:  youtube  || '',
    linkedin: linkedin || '',
  };

  await author.save();
  res.json(author);
});

// Admin stats
router.get('/stats', protect, adminOnly, async (req, res) => {
  const Post = require('../models/Post');
  const Comment = require('../models/Comment');
  const User = require('../models/User');

  const [posts, comments, users] = await Promise.all([
    Post.countDocuments(),
    Comment.countDocuments(),
    User.countDocuments(),
  ]);

  const totalLikes = await Post.aggregate([
    { $project: { likeCount: { $size: '$likes' } } },
    { $group: { _id: null, total: { $sum: '$likeCount' } } },
  ]);

  res.json({
    posts,
    comments,
    users,
    likes: totalLikes[0]?.total || 0,
  });
});

module.exports = router;
