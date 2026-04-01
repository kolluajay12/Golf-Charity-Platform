const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const auth = require('../middleware/auth');
const WinnerProof = require('../models/WinnerProof');
const User = require('../models/User');

// Configure multer storage
const storage = multer.diskStorage({
  destination: function(req, file, cb) {
    cb(null, 'uploads/');
  },
  filename: function(req, file, cb) {
    cb(null, req.user.id + '-' + Date.now() + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 5000000 }, // 5MB limit
  fileFilter: function(req, file, cb) {
    checkFileType(file, cb);
  }
});

function checkFileType(file, cb) {
  const filetypes = /jpeg|jpg|png|pdf/;
  const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = filetypes.test(file.mimetype);

  if (mimetype && extname) {
    return cb(null, true);
  } else {
    cb('Error: Images and PDFs Only!');
  }
}

// @route   POST api/uploads/proof
// @desc    Upload a winner proof document
// @access  Private
router.post('/proof', [auth, upload.single('proofFile')], async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ msg: 'Please upload a file' });
  }

  const { drawId } = req.body;
  if (!drawId) {
    return res.status(400).json({ msg: 'Draw ID is required' });
  }

  try {
    const fileUrl = `/uploads/${req.file.filename}`;

    const newProof = new WinnerProof({
      user: req.user.id,
      draw: drawId,
      fileUrl: fileUrl,
      status: 'pending'
    });

    await newProof.save();

    // Optionally update user's winnings array for UI tracking
    await User.updateOne(
      { _id: req.user.id, 'winnings.draw': drawId },
      { $set: { 'winnings.$.proofStatus': 'pending', 'winnings.$.proofUrl': fileUrl } }
    );

    res.json(newProof);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

module.exports = router;
