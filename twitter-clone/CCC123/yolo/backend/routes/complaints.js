const express = require("express");
const Complaint = require("../models/Complaint");
const User = require("../models/User");
const router = express.Router();

// Create complaint
router.post("/", async (req, res) => {
  try {
    const user = await User.findOne({ email: req.body.email });
const userName = user ? user.name : req.body.email;
    const complaint = new Complaint(req.body);
    await complaint.save();
    res.json(complaint);
  } catch (err) {
    res.status(500).json({ error: "Failed to submit complaint" });
  }
});

// Get complaints
router.get("/", async (req, res) => {
  try {
    const { email } = req.query;
    let complaints;

    if (email) {
      // Student → only their complaints
      complaints = await Complaint.find({ email }).sort({ createdAt: -1 });
    } else {
      // Admin → all complaints
      complaints = await Complaint.find().sort({ createdAt: -1 });
    }

    res.json(complaints);
  } catch (err) {
    res.status(500).json({ error: "Failed to load complaints" });
  }
});

// Update complaint status (for admins)
router.patch("/:id/status", async (req, res) => {
  try {
    const { status } = req.body;
    const complaint = await Complaint.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );
    res.json(complaint);
  } catch (err) {
    res.status(500).json({ error: "Failed to update status" });
  }
});

module.exports = router;
