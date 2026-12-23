require('dotenv').config();
const express = require('express');
const mqtt = require('mqtt');
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { Measure, User } = require('./models');

const app = express();
app.use(express.json());

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (typeof email !== 'string' || typeof password !== 'string')
    return res.status(400).json({ error: 'email and password required' });
  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user || !(await bcrypt.compare(password, user.passwordHash)))
    return res.status(401).json({ error: 'wrong credentials' });
  const token = jwt.sign({ id: user.id, role: user.role },
    process.env.JWT_SECRET, { expiresIn: '2h' });
  res.json({ token, role: user.role });
});

function auth(req, res, next) {
  try {
    const token = (req.headers.authorization || '').replace('Bearer ', '');
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'not authenticated' });
  }
}
const adminOnly = (req, res, next) =>
  req.user.role === 'ADMIN' ? next() : res.status(403).json({ error: 'forbidden' });

app.get('/api/measures', auth, adminOnly, async (req, res) => {
  res.json(await Measure.find().sort({ timestamp: -1 }).limit(20));
});
require('./rooms')(app, auth, adminOnly);
require('./devices')(app, auth, adminOnly);

async function start() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('MongoDB connected');
  require('./users')(app, auth, adminOnly);
  const client = mqtt.connect(process.env.MQTT_URL);
  client.on('connect', () => {
    console.log('MQTT connected');
    client.subscribe(process.env.BASE_TOPIC + '/telemetry');
  });
  client.on('error', (e) => console.log('MQTT error:', e.message));
  client.on('message', async (topic, payload) => {
    try {
       if (!topic.endsWith('/telemetry')) return;
      const data = JSON.parse(payload.toString());
      if (new Date(data.timestamp).getFullYear() < 2025) return;
      await Measure.create(data);
      console.log('Saved:', data.temperature);
    } catch (e) {
      console.log('Rejected:', e.message);
    }
  });
    require('./commands')(app, auth, client);
      require('./scenarios')(app, auth, adminOnly, client);
  require('./alerts')(app, auth, adminOnly, client);
  app.listen(3000, () => console.log('API on http://localhost:3000'));
}
start().catch((e) => console.log('Error:', e.message));