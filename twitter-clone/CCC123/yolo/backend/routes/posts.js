const express = require("express");
const router = express.Router();
const Post = require("../models/Post");
const User = require("../models/User");
const multer = require("multer");
const path = require("path");

// --- Multer setup ---
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "uploads/"),
  filename: (req, file, cb) =>
    cb(null, Date.now() + path.extname(file.originalname)),
});
const upload = multer({ storage });

// 📌 Get posts (filter by authorEmail optional)
router.get("/", async (req, res) => {
  try {
    let filter = {};
    if (req.query.authorEmail) {
      filter = {
        $or: [
          { authorEmail: req.query.authorEmail },
          { author: req.query.authorEmail },
        ],
      };
    }
    const posts = await Post.find(filter).sort({ createdAt: -1 });
    res.json(posts);
  } catch (err) {
    console.error("Error fetching posts:", err);
    res.status(500).json({ error: err.message });
  }
});

// 📌 Create post (admin/club only)
router.post(
  "/",
  upload.fields([{ name: "image" }, { name: "document" }]),
  async (req, res) => {
    const { author, role, content, link, poll } = req.body;

    if (role === "user")
      return res.status(403).json({ msg: "Users cannot post" });

    try {
      const user = await User.findOne({ email: author });
      const authorName = user ? user.name : author;

      const newPost = new Post({
        author: authorName,
        authorEmail: author,
        role,
        content,
        link,
        poll: poll ? JSON.parse(poll) : [],
        image: req.files?.image?.[0]?.filename || null,
        document: req.files?.document?.[0]?.filename || null,
      });

      await newPost.save();
      res.json(newPost);
    } catch (err) {
      console.error("Error creating post:", err);
      res.status(400).json({ error: err.message });
    }
  }
);

// ❤️ Like/unlike a post
router.post("/:id/like", async (req, res) => {
  try {
    const { user } = req.body;
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ msg: "Post not found" });

    if (!post.likes) post.likes = [];

    if (post.likes.includes(user)) {
      post.likes = post.likes.filter((u) => u !== user);
    } else {
      post.likes.push(user);
    }

    await post.save();
    res.json({ likes: post.likes.length, likedBy: post.likes });
  } catch (err) {
    console.error("Error liking post:", err);
    res.status(500).json({ msg: "Error liking post" });
  }
});

// 💬 Add a comment to a post (store user's name instead of email)
router.post("/:id/comment", async (req, res) => {
  try {
    const { user, text } = req.body; // 'user' is email sent from frontend
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ msg: "Post not found" });

    // 🔍 Find user's name from database
    const commenter = await User.findOne({ email: user });
    const displayName = commenter ? commenter.name : user;

    if (!post.comments) post.comments = [];

    // 📝 Save comment with name
    const comment = { user: displayName, text, createdAt: new Date() };
    post.comments.push(comment);

    await post.save();
    res.json(post.comments);
  } catch (err) {
    console.error("Error adding comment:", err);
    res.status(500).json({ msg: "Error adding comment" });
  }
});



// 🗳️ Vote on a poll
router.post("/:id/vote", async (req, res) => {
  try {
    const { index, user } = req.body;
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ msg: "Post not found" });

    if (!post.poll || !Array.isArray(post.poll)) {
      return res.status(400).json({ msg: "No poll available" });
    }

    for (let option of post.poll) {
      if (option.voters?.includes(user)) {
        return res.status(400).json({ msg: "You already voted" });
      }
    }

    if (!post.poll[index]) {
      return res.status(400).json({ msg: "Invalid poll option" });
    }

    post.poll[index].votes = (post.poll[index].votes || 0) + 1;
    post.poll[index].voters = post.poll[index].voters || [];
    post.poll[index].voters.push(user);

    await post.save();
    res.json(post.poll);
  } catch (err) {
    console.error("Error voting on poll:", err);
    res.status(500).json({ msg: "Error voting on poll" });
  }
});

// 🗑️ Delete post (admin or owner)
router.delete("/:id", async (req, res) => {
  const { requester, requesterRole } = req.body;

  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ msg: "Post not found" });

    if (requesterRole !== "admin" && post.authorEmail !== requester) {
      return res.status(403).json({ msg: "Unauthorized" });
    }

    await post.deleteOne();
    res.json({ msg: "✅ Post deleted successfully" });
  } catch (err) {
    console.error("Error deleting post:", err);
    res.status(500).json({ msg: "Server error" });
  }
});

module.exports = router;
