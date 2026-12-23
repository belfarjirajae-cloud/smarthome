const mongoose = require('mongoose');

const Threshold = mongoose.model('Threshold', new mongoose.Schema({
  min: { type: Number, required: true },
  max: { type: Number, required: true }
}));
const Alert = mongoose.model('Alert', new mongoose.Schema({
  type: String,
  message: String,
  timestamp: { type: Date, default: Date.now, index: true }
}));

module.exports = (app, auth, adminOnly, client) => {
  const base = process.env.BASE_TOPIC;
  let outside = false;
  client.subscribe(base + '/status');

  client.on('message', async (topic, payload) => {
    try {
      if (topic === base + '/status' && payload.toString() === 'offline')
        await Alert.create({ type: 'offline', message: 'ESP32 offline' });
      if (topic === base + '/telemetry') {
        const { temperature } = JSON.parse(payload.toString());
        const t = await Threshold.findOne();
        if (!t) return;
        const now = temperature < t.min || temperature > t.max;
        const crossed = now && !outside;
        outside = now;
        if (crossed)
          await Alert.create({ type: 'temperature', message: 'Temperature ' + temperature });
      }
    } catch (e) { console.log('Alert:', e.message); }
  });

  app.get('/api/threshold', auth, adminOnly, async (req, res) => {
    res.json(await Threshold.findOne());
  });
  app.put('/api/threshold', auth, adminOnly, async (req, res) => {
    const { min, max } = req.body || {};
    if (typeof min !== 'number' || typeof max !== 'number' || min >= max)
      return res.status(400).json({ error: 'min and max required, min < max' });
    res.json(await Threshold.findOneAndUpdate({}, { min, max },
      { upsert: true, returnDocument: 'after' }));
  });
  app.get('/api/alerts', auth, async (req, res) => {
    res.json(await Alert.find().sort({ timestamp: -1 }).limit(50));
  });
};