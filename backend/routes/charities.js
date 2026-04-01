const express = require('express');
const router = express.Router();
const Charity = require('../models/Charity');

// Get all charities
router.get('/', async (req, res) => {
  try {
    let charities = await Charity.find();
    if (charities.length === 0) {
      // Seed initial charities if DB is empty
      const fallbacks = [
        { name: 'Golfers Against Cancer', description: 'Funding cancer research through the power of the golf community.', totalRaised: 12500, status: 'active' },
        { name: 'First Tee Options', description: 'Empowering youth through the game of golf to build character and values.', totalRaised: 8400, status: 'active' },
        { name: 'Green Drives', description: 'Sustainability initiatives to make golf courses carbon neutral by 2030.', totalRaised: 5200, status: 'active' }
      ];
      await Charity.insertMany(fallbacks);
      charities = await Charity.find();
    }
    res.json(charities);
  } catch (err) {
    res.status(500).send('Server Error');
  }
});

module.exports = router;
