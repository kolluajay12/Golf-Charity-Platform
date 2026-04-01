const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Score = require('../models/Score');
const Charity = require('../models/Charity');
const Draw = require('../models/Draw');
const WinnerProof = require('../models/WinnerProof');
const auth = require('../middleware/auth');

// Simple admin check middleware
const adminAuth = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    res.status(403).json({ msg: 'Access denied: Admins only' });
  }
};

// Overview Stats
router.get('/stats', [auth, adminAuth], async (req, res) => {
  try {
    const userCount = await User.countDocuments({ role: { $ne: 'admin' } });
    
    const activeUsers = await User.find({ role: { $ne: 'admin' }, 'subscription.status': 'active' }, 'subscription.plan');
    const activeSubs = activeUsers.length;
    let monthlyCount = 0;
    let yearlyCount = 0;
    activeUsers.forEach(u => {
      if (u.subscription?.plan === 'monthly') monthlyCount++;
      if (u.subscription?.plan === 'yearly') yearlyCount++;
    });
    const totalCharityContribution = (monthlyCount * 1.00) + (yearlyCount * 10.00);

    const totalScores = await Score.countDocuments();
    const charityCount = await Charity.countDocuments();
    const pendingProofsCount = await WinnerProof.countDocuments({ status: 'pending' });
    
    // Instead of historical summation, calculate the live active potential prize pool dynamically
    const totalPrizePool = (monthlyCount * 10.00) + (yearlyCount * 100.00);
    
    const totalDraws = await Draw.countDocuments();

    res.json({
      userCount,
      activeSubs,
      totalScores,
      charityCount,
      pendingProofsCount,
      totalPrizePool,
      totalCharityContribution,
      totalDraws
    });
  } catch (err) {
    res.status(500).send('Server Error');
  }
});

// GET all users
router.get('/users', [auth, adminAuth], async (req, res) => {
  try {
    const users = await User.find({ role: { $ne: 'admin' } }).select('-password').sort({ createdAt: -1 });
    res.json(users);
  } catch (err) {
    res.status(500).send('Server Error');
  }
});

// Update user role
router.put('/users/:id/role', [auth, adminAuth], async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(req.params.id, { role: req.body.role }, { new: true });
    res.json(user);
  } catch (err) {
    res.status(500).send('Server Error');
  }
});

// Update user subscription manually
router.put('/users/:id/subscription', [auth, adminAuth], async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ msg: 'User not found' });

    user.subscription.status = req.body.status || user.subscription.status;
    if (req.body.validUntil) {
      user.subscription.validUntil = new Date(req.body.validUntil);
    }

    await user.save();
    res.json(user);
  } catch (err) {
    res.status(500).send('Server Error');
  }
});

// Charities Management

// GET all charities (admin view)
router.get('/charities', [auth, adminAuth], async (req, res) => {
  try {
    const charities = await Charity.find().sort({ createdAt: -1 });
    res.json(charities);
  } catch (err) {
    res.status(500).send('Server Error');
  }
});

// POST new charity
router.post('/charities', [auth, adminAuth], async (req, res) => {
  try {
    const newCharity = new Charity(req.body);
    const charity = await newCharity.save();
    res.json(charity);
  } catch (err) {
    res.status(500).send('Server Error');
  }
});

// PUT update charity
router.put('/charities/:id', [auth, adminAuth], async (req, res) => {
  try {
    const charity = await Charity.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(charity);
  } catch (err) {
    res.status(500).send('Server Error');
  }
});

// DELETE charity
router.delete('/charities/:id', [auth, adminAuth], async (req, res) => {
  try {
    await Charity.findByIdAndDelete(req.params.id);
    res.json({ msg: 'Charity removed' });
  } catch (err) {
    res.status(500).send('Server Error');
  }
});

// Draw Engine

// GET all draws
router.get('/draws', [auth, adminAuth], async (req, res) => {
  try {
    const draws = await Draw.find().populate('winners.user', 'name email').sort({ createdAt: -1 });
    res.json(draws);
  } catch (err) {
    res.status(500).send('Server Error');
  }
});

// Simulate a draw
router.post('/draws/simulate', [auth, adminAuth], async (req, res) => {
  try {
    const { logicType, jackpotRollover } = req.body;
    let winningNumbers = [];

    // Calculate Dynamic Prize Pool from Subs
    const activeUsers = await User.find({ 'subscription.status': 'active' }, 'subscription.plan');
    let monthlyCount = 0;
    let yearlyCount = 0;
    activeUsers.forEach(u => {
      if (u.subscription.plan === 'monthly') monthlyCount++;
      if (u.subscription.plan === 'yearly') yearlyCount++;
    });

    const revenue = (monthlyCount * 10) + (yearlyCount * 100);
    const totalPoolGenerated = parseFloat(revenue.toFixed(2));

    const match5Total = parseFloat(((totalPoolGenerated * 0.40) + (jackpotRollover || 0)).toFixed(2));
    const match4Total = parseFloat((totalPoolGenerated * 0.35).toFixed(2));
    const match3Total = parseFloat((totalPoolGenerated * 0.25).toFixed(2));

    if (logicType === 'algorithmic') {
      const scores = await Score.find({ stablefordPoints: { $exists: true } }).limit(5000);
      const freqs = {};
      scores.forEach(s => {
        let sc = s.stablefordPoints;
        if (sc >= 1 && sc <= 50) {
          freqs[sc] = (freqs[sc] || 0) + 1;
        }
      });
      const pool = [];
      for(let i=1; i<=50; i++) {
        let weight = freqs[i] || 1; 
        for(let w=0; w<weight; w++) pool.push(i);
      }
      while(winningNumbers.length < 5 && pool.length > 0) {
        let val = pool[Math.floor(Math.random() * pool.length)];
        if(!winningNumbers.includes(val)) winningNumbers.push(val);
      }
    }
    
    // Fill to 5 if needed (or if random logic)
    while(winningNumbers.length < 5) {
      let val = Math.floor(Math.random() * 50) + 1;
      if(!winningNumbers.includes(val)) winningNumbers.push(val);
    }
    winningNumbers.sort((a,b) => a - b);

    // Check all players' recent scores
    const usersWithScores = await User.find({ role: { $ne: 'admin' }, 'subscription.status': 'active' }, '_id name email');
    const winners = [];
    let matchCounts = { 5: 0, 4: 0, 3: 0 };
    
    for (const u of usersWithScores) {
      const recentScores = await Score.find({ user: u._id }).sort({ date: -1 }).limit(5);
      if (recentScores.length > 0) {
        const entryNumbers = recentScores.map(s => s.stablefordPoints || 0);
        let matched = entryNumbers.filter(n => winningNumbers.includes(n)).length;
        if (matched >= 3) {
          matchCounts[matched]++;
          winners.push({
            user: { _id: u._id, name: u.name, email: u.email },
            matchedCount: matched
          });
        }
      }
    }

    // Split payouts evenly per tier
    const m5Count = matchCounts[5] || 0;
    const m4Count = matchCounts[4] || 0;
    const m3Count = matchCounts[3] || 0;
    
    const individualMatch5Prize = m5Count > 0 ? parseFloat((match5Total / m5Count).toFixed(2)) : 0;
    const individualMatch4Prize = m4Count > 0 ? parseFloat((match4Total / m4Count).toFixed(2)) : 0;
    const individualMatch3Prize = m3Count > 0 ? parseFloat((match3Total / m3Count).toFixed(2)) : 0;

    const splitPrizes = {
      match5Total, match4Total, match3Total,
      match5Individual: individualMatch5Prize,
      match4Individual: individualMatch4Prize,
      match3Individual: individualMatch3Prize
    };

    res.json({
      winningNumbers,
      matchCounts,
      winners,
      totalPoolGenerated,
      splitPrizes
    });
  } catch (err) {
    console.error(err);
    res.status(500).send('Server Error');
  }
});

// Publish simulated draw
router.post('/draws/publish', [auth, adminAuth], async (req, res) => {
  try {
    const { monthYear, prizeDescription, winningNumbers, totalPoolGenerated, splitPrizes, matchCounts, winners, jackpotRollover } = req.body;
    
    let generatedRollover = 0;
    // Jackpots roll over if unclaimed
    if (matchCounts[5] === 0) {
      generatedRollover = splitPrizes.match5Total; 
    }

    const newDraw = new Draw({
      monthYear,
      prizeDescription,
      status: 'published',
      winningNumbers,
      totalPoolGenerated,
      jackpotRollover: jackpotRollover || 0,
      generatedRollover,
      prizes: {
        match5: splitPrizes.match5Individual,
        match4: splitPrizes.match4Individual,
        match3: splitPrizes.match3Individual
      },
      winners: winners.map(w => ({
        user: w.user._id,
        matchedCount: w.matchedCount,
        prizeAmount: w.matchedCount === 5 ? splitPrizes.match5Individual : (w.matchedCount === 4 ? splitPrizes.match4Individual : splitPrizes.match3Individual)
      }))
    });

    await newDraw.save();

    // Distribute winnings
    for (const winner of newDraw.winners) {
      if (winner.prizeAmount > 0) {
        await User.findByIdAndUpdate(winner.user, {
          $push: {
            winnings: {
              draw: newDraw._id,
              amount: winner.prizeAmount,
              dateWon: new Date(),
              proofStatus: 'pending'
            }
          }
        });
      }
    }

    res.json(newDraw);
  } catch (err) {
    console.error(err);
    res.status(500).send('Server Error');
  }
});

// GET all winner proofs
router.get('/proofs', [auth, adminAuth], async (req, res) => {
  try {
    const proofs = await WinnerProof.find()
      .populate('user', 'name email')
      .populate('draw', 'monthYear prizeDescription')
      .sort({ uploadedAt: -1 });
    res.json(proofs);
  } catch (err) {
    res.status(500).send('Server Error');
  }
});

// Update winner proof status (approve/reject)
router.put('/proofs/:id/status', [auth, adminAuth], async (req, res) => {
  const { status, reviewNotes } = req.body;
  try {
    const proof = await WinnerProof.findById(req.params.id);
    if (!proof) return res.status(404).json({ msg: 'Proof not found' });

    proof.status = status;
    proof.reviewNotes = reviewNotes;
    proof.reviewedBy = req.user.id;
    await proof.save();

    // Also update the UI tracking inside the User document
    await User.updateOne(
      { _id: proof.user, 'winnings.draw': proof.draw },
      { $set: { 'winnings.$.proofStatus': status === 'paid' ? 'paid' : (status === 'approved' ? 'verified' : (status === 'rejected' ? 'rejected' : 'pending')) } }
    );

    res.json(proof);
  } catch (err) {
    res.status(500).send('Server Error');
  }
});

module.exports = router;
