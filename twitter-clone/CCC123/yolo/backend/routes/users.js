const express = require("express");
const router = express.Router();
const User = require("../models/User");
const bcrypt = require("bcryptjs");
const axios = require("axios");
const csv = require("csvtojson"); // 📦 for reading Google Sheet CSV

// ✅ Create new user/club/admin
router.post("/", async (req, res) => {
  try {
    const { email, password, role, name, bio, department, year } = req.body;

    if (!email || !password || !role) {
      return res
        .status(400)
        .json({ msg: "Email, password and role are required" });
    }

    const existing = await User.findOne({ email });
    if (existing) return res.status(400).json({ msg: "User already exists" });

    const passwordHash = await bcrypt.hash(password, 10);

    const newUser = new User({
      email,
      passwordHash,
      role,
      name,
      bio,
      department,
      year,
    });

    await newUser.save();
    res.json(newUser);
  } catch (err) {
    console.error(err.message);
    res.status(500).send("Server error");
  }
});

// ✅ Get all users (supports ?role=club)
router.get("/", async (req, res) => {
  try {
    const role = req.query.role;
    let users;

    if (role) {
      users = await User.find({ role });
    } else {
      users = await User.find();
    }

    res.json(users);
  } catch (err) {
    console.error(err.message);
    res.status(500).send("Server error");
  }
});

// ✅ Get user by email
router.get("/by-email/:email", async (req, res) => {
  try {
    const user = await User.findOne({ email: req.params.email });
    if (!user) return res.status(404).json({ msg: "User not found" });
    res.json(user);
  } catch (err) {
    console.error(err.message);
    res.status(500).send("Server error");
  }
});

// ✅ Update profile by user ID
router.put("/:id", async (req, res) => {
  try {
    const allowed = ["name", "bio", "department", "year", "role", "password"];
    const updates = {};
    for (const key of Object.keys(req.body)) {
      if (allowed.includes(key)) updates[key] = req.body[key];
    }

    if (updates.password) {
      updates.passwordHash = await bcrypt.hash(updates.password, 10);
      delete updates.password;
    }

    const user = await User.findByIdAndUpdate(req.params.id, updates, {
      new: true,
    });
    if (!user) return res.status(404).json({ msg: "User not found" });
    res.json(user);
  } catch (err) {
    console.error(err.message);
    res.status(500).send("Server error");
  }
});

// ✅ Update profile by email
router.put("/by-email/:email", async (req, res) => {
  try {
    const allowed = ["name", "bio", "department", "year", "role", "password"];
    const updates = {};
    for (const key of Object.keys(req.body)) {
      if (allowed.includes(key)) updates[key] = req.body[key];
    }

    if (updates.password) {
      updates.passwordHash = await bcrypt.hash(updates.password, 10);
      delete updates.password;
    }

    const user = await User.findOneAndUpdate(
      { email: req.params.email },
      updates,
      { new: true }
    );
    if (!user) return res.status(404).json({ msg: "User not found" });
    res.json(user);
  } catch (err) {
    console.error(err.message);
    res.status(500).send("Server error");
  }
});

// 🔒 ✅ Change password securely (for user, admin, club)
router.put("/change-password/:email", async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const email = req.params.email;

    if (!currentPassword || !newPassword)
      return res.status(400).json({ msg: "All fields are required" });

    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ msg: "User not found" });

    const storedPassword = user.passwordHash || user.password;
    if (!storedPassword)
      return res.status(400).json({ msg: "No password found for this user" });

    const isMatch = await bcrypt.compare(currentPassword, storedPassword);
    if (!isMatch)
      return res.status(400).json({ msg: "Incorrect current password" });

    const newHash = await bcrypt.hash(newPassword, 10);
    user.passwordHash = newHash;
    if (user.password) delete user.password;

    await user.save();

    res.json({ msg: "✅ Password updated successfully" });
  } catch (err) {
    console.error("Error changing password:", err);
    res.status(500).json({ msg: "Server error changing password" });
  }
});


// 🧩 ✅ NEW: Sync users directly from Google Sheet (CSV link)
router.post("/sync-sheet", async (req, res) => {
  try {
    // 👇 Either take link from request or hardcode your sheet here
    const sheetUrl =
      req.body.sheetUrl ||
      "https://docs.google.com/spreadsheets/d/e/2PACX-1vQY7WW5zsTfsZHJBhD3BW7gLSzXM2FlcVahRY5LSVxESUhlS21467pr3P5mKr7gZ5P6s6OJzR6o6vcB/pub?output=csv";

    const response = await axios.get(sheetUrl);
    const users = await csv().fromString(response.data);

    if (!users.length)
      return res.status(400).json({ msg: "No users found in sheet" });

    let added = 0,
      skipped = 0;

    for (const u of users) {
      const { email, password, role, name, bio, department, year } = u;
      if (!email || !password || !role) {
        skipped++;
        continue;
      }

      const existing = await User.findOne({ email });
      if (existing) {
        skipped++;
        continue;
      }

      const passwordHash = await bcrypt.hash(password, 10);
      await User.create({
        email,
        passwordHash,
        role,
        name,
        bio,
        department,
        year,
      });
      added++;
    }

    res.json({
      msg: `✅ ${added} users added, ${skipped} skipped (already existed or invalid).`,
    });
  } catch (err) {
    console.error("Error syncing Google Sheet:", err.message);
    res
      .status(500)
      .json({ msg: "Server error while syncing users from Google Sheet" });
  }
});

module.exports = router;
