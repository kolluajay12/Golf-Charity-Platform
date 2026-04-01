const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Register user
router.post('/register', async (req, res) => {
  const { name, email, password, role } = req.body;
  try {
    let user = await User.findOne({ email });
    if (user) return res.status(400).json({ msg: 'User already exists' });

    user = new User({ name, email, password, role: role || 'user' });
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(password, salt);
    await user.save();

    const payload = { user: { id: user.id, role: user.role } };
    jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: 360000 }, (err, token) => {
      if (err) throw err;
      res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
    });
  } catch (err) {
    console.error(err); res.status(500).send('Server Error');
  }
});

// Login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ msg: 'Invalid Credentials' });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ msg: 'Invalid Credentials' });

    const payload = { user: { id: user.id, role: user.role } };
    jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: 360000 }, (err, token) => {
      if (err) throw err;
      res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
    });
  } catch (err) {
    console.error(err); res.status(500).send('Server Error');
  }
});

// Get current user details
router.get('/me', require('../middleware/auth'), async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .select('-password')
      .populate('supportedCharity')
      .populate('winnings.draw');
    res.json(user);
  } catch (err) {
    console.error(err); res.status(500).send('Server Error');
  }
});

// Update profile details
router.put('/profile', require('../middleware/auth'), async (req, res) => {
  const { name, supportedCharity, handicap, customCharityPercentage } = req.body;
  try {
    let user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ msg: 'User not found' });

    if (name) user.name = name;
    if (supportedCharity !== undefined) {
      if (supportedCharity === '') {
        user.supportedCharity = undefined; // unset
      } else {
        user.supportedCharity = supportedCharity;
      }
    }
    if (handicap !== undefined) user.handicap = isNaN(Number(handicap)) ? 0 : Number(handicap);
    if (customCharityPercentage !== undefined) {
      user.customCharityPercentage = Math.max(10, Math.min(100, Number(customCharityPercentage) || 10));
    }

    await user.save();
    res.json(user);
  } catch (err) {
    console.error(err); res.status(500).send('Server Error');
  }
});

// Mock Subscription Endpoint
router.post('/subscribe', require('../middleware/auth'), async (req, res) => {
  const { plan } = req.body;
  try {
    let user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ msg: 'User not found' });

    // Mock successful subscription
    user.subscription.status = 'active';
    user.subscription.plan = plan || 'monthly';
    user.subscription.stripeCustomerId = 'mock_cus_' + Date.now();
    
    // Set expiry to 30 days from now
    const expiry = new Date();
    expiry.setDate(expiry.getDate() + 30);
    user.subscription.validUntil = expiry;

    await user.save();
    res.json({ msg: 'Subscription successful', subscription: user.subscription });
  } catch (err) {
    console.error(err); res.status(500).send('Server Error');
  }
});

module.exports = router;

