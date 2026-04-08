const mongoose = require('mongoose');

// Singleton profile for the blog author
const authorSchema = new mongoose.Schema({
  name: { type: String, required: true },
  bio: { type: String, default: '' },
  avatar: { type: String, default: '' },
  tagline: { type: String, default: '' },
  social: {
    facebook: { type: String, default: '' },
    youtube:  { type: String, default: '' },
    linkedin: { type: String, default: '' },
  },
});

module.exports = mongoose.model('Author', authorSchema);
