const express = require('express');
const router = express.Router();
const Score = require('../models/Score');
const User = require('../models/User');
const auth = require('../middleware/auth');

// Add new score
router.post('/', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user || user.subscription?.status !== 'active') {
      return res.status(403).json({ msg: 'Active subscription required to log scores.' });
    }

    const { courseName, stablefordPoints, grossScore, handicap, date, chosenCharity } = req.body;
    
    if (stablefordPoints < 1 || stablefordPoints > 45) {
      return res.status(400).json({ msg: 'Stableford points must be between 1 and 45.' });
    }

    // Keep only latest 5 scores logic
    const scoreCount = await Score.countDocuments({ user: req.user.id });
    if (scoreCount >= 5) {
      const oldestScore = await Score.findOne({ user: req.user.id }).sort({ date: 1, createdAt: 1 });
      if (oldestScore) await Score.findByIdAndDelete(oldestScore._id);
    }

    const newScore = new Score({
      user: req.user.id,
      courseName,
      stablefordPoints,
      grossScore,
      handicap,
      date,
      chosenCharity
    });
    const score = await newScore.save();
    res.json(score);
  } catch (err) {
    res.status(500).send('Server Error');
  }
});

// Get user scores
router.get('/', auth, async (req, res) => {
  try {
    const scores = await Score.find({ user: req.user.id }).sort({ date: -1 });
    res.json(scores);
  } catch (err) {
    res.status(500).send('Server Error');
  }
});

// Update a score
router.put('/:id', auth, async (req, res) => {
  try {
    let score = await Score.findById(req.params.id);
    if (!score) return res.status(404).json({ msg: 'Score not found' });
    
    // Make sure user owns this score
    if (score.user.toString() !== req.user.id) {
      return res.status(401).json({ msg: 'Not authorized to edit this score' });
    }

    const { courseName, stablefordPoints, grossScore, handicap, date } = req.body;
    
    if (stablefordPoints && (stablefordPoints < 1 || stablefordPoints > 45)) {
      return res.status(400).json({ msg: 'Stableford points must be between 1 and 45.' });
    }

    score.courseName = courseName || score.courseName;
    score.stablefordPoints = stablefordPoints || score.stablefordPoints;
    score.grossScore = grossScore || score.grossScore;
    score.handicap = handicap || score.handicap;
    if (date) score.date = date;
    
    await score.save();
    res.json(score);
  } catch (err) {
    res.status(500).send('Server Error');
  }
});

module.exports = router;
