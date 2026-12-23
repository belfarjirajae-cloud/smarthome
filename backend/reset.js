require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const { User } = require('./models');

async function reset() {
  await mongoose.connect(process.env.MONGO_URI);
  const email = process.env.ADMIN_EMAIL.trim().toLowerCase();
  const passwordHash = await bcrypt.hash(process.env.ADMIN_PASSWORD, 10);
  await User.updateOne({ email }, { passwordHash, role: 'ADMIN' }, { upsert: true });
  console.log('Admin ready:', email);
  await mongoose.disconnect();
}
reset().catch((e) => console.log('Error:', e.message));