const mongoose = require("mongoose");

const PostSchema = new mongoose.Schema({
  author: String,          // ✅ Name
  authorEmail: String,     // ✅ For filtering by club
  role: String,
  content: String,
  link: String,
  image: String,
  document: String,
  poll: [
    {
      text: String,
      votes: { type: Number, default: 0 },
      voters: [String],
    },
  ],
  likes: [String],
  comments: [
    { user: String, text: String, createdAt: { type: Date, default: Date.now } },
  ],
  createdAt: { type: Date, default: Date.now },
});


module.exports = mongoose.model("Post", PostSchema);
