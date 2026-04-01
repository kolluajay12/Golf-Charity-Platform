const mongoose = require('mongoose');
require('dotenv').config();
const User = require('./models/User');

(async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to DB');

    const user = await User.findOne({});
    if (!user) {
      console.log('No user found');
      process.exit(0);
    }
    console.log('Found user:', user.email);

    user.customCharityPercentage = 50;
    
    await user.save();
    console.log('Save successful');
  } catch (err) {
    console.error('SAVE ERROR:', err);
  } finally {
    process.exit(0);
  }
})();