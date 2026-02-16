const express = require('express');
const router = express.Router();
const Event = require('../models/Event');
const User = require('../models/User');

// Get all events (public)
router.get('/', async (req, res) => {
  try {
    const events = await Event.find().sort({ date: 1, createdAt: -1 });
    res.json(events);
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: 'Server error' });
  }
});

// Create event (only admin or club)
router.post('/', async (req, res) => {
  try {
    const { title, description, date, time, location, createdBy, role } = req.body;
    if (!title || !createdBy || !role) return res.status(400).json({ msg: 'Missing required fields' });
    if (!['admin','club'].includes(role)) return res.status(403).json({ msg: 'Only admin or club can create events' });

    const ev = new Event({ title, description, date, time, location, createdBy, role });
    await ev.save();
    res.json(ev);
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: 'Server error' });
  }
});

// Update event (only creator or admin)
router.put('/:id', async (req, res) => {
  try {
    const { title, description, date, time, location, requester, requesterRole } = req.body;
    const ev = await Event.findById(req.params.id);
    if (!ev) return res.status(404).json({ msg: 'Event not found' });

    // allow if requester is admin or the creator (match by createdBy email/name)
    if (requesterRole !== 'admin' && ev.createdBy !== requester) {
      return res.status(403).json({ msg: 'Unauthorized' });
    }

    if (title) ev.title = title;
    if (description) ev.description = description;
    if (date) ev.date = date;
    if (time) ev.time = time;
    if (location) ev.location = location;

    await ev.save();
    res.json(ev);
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: 'Server error' });
  }
});

// Delete event (only creator or admin)
router.delete('/:id', async (req, res) => {
  try {
    const { requester, requesterRole } = req.body;
    const ev = await Event.findById(req.params.id);
    if (!ev) return res.status(404).json({ msg: 'Event not found' });

    if (requesterRole !== 'admin' && ev.createdBy !== requester) {
      return res.status(403).json({ msg: 'Unauthorized' });
    }

    await ev.deleteOne();
    res.json({ msg: 'Event deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: 'Server error' });
  }
});

module.exports = router;
