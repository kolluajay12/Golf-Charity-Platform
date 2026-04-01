const express = require('express');
const router = express.Router();
const Event = require('../models/Event');

// Middleware to check admin role
const isAdmin = async (req, res, next) => {
  const User = require('../models/User');
  if (!req.user) return res.status(401).json({ msg: 'No token, authorization denied' });
  try {
    const user = await User.findById(req.user.id);
    if (user.role !== 'admin') return res.status(403).json({ msg: 'Access denied: Admins only' });
    next();
  } catch (err) {
    res.status(500).send('Server Error');
  }
};

const auth = require('../middleware/auth');

// Get all events
router.get('/', async (req, res) => {
  try {
    const events = await Event.find().sort({ date: 1 }).populate('charity', 'name');
    res.json(events);
  } catch (err) {
    res.status(500).send('Server Error');
  }
});

// Create event (Admin only)
router.post('/', [auth, isAdmin], async (req, res) => {
  try {
    const newEvent = new Event(req.body);
    const event = await newEvent.save();
    res.json(event);
  } catch (err) {
    res.status(500).send('Server Error');
  }
});

// Update event (Admin only)
router.put('/:id', [auth, isAdmin], async (req, res) => {
  try {
    const event = await Event.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(event);
  } catch (err) {
    res.status(500).send('Server Error');
  }
});

// Delete event (Admin only)
router.delete('/:id', [auth, isAdmin], async (req, res) => {
  try {
    await Event.findByIdAndDelete(req.params.id);
    res.json({ msg: 'Event removed' });
  } catch (err) {
    res.status(500).send('Server Error');
  }
});

module.exports = router;
