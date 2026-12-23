require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const { User } = require('./models');

async function seed() {
  await mongoose.connect(process.env.MONGO_URI);
  const email = process.env.ADMIN_EMAIL.toLowerCase();
  if (await User.findOne({ email })) {
    console.log('Admin already exists');
  } else {
    const passwordHash = await bcrypt.hash(process.env.ADMIN_PASSWORD, 10);
    await User.create({ email, passwordHash, role: 'ADMIN' });
    console.log('Admin created');
  }
  await mongoose.disconnect();
}
seed().catch((e) => console.log('Error:', e.message));