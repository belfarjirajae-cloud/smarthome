const mongoose = require('mongoose');
const { Device } = require('./models');

const CommandLog = mongoose.model('CommandLog', new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  device: { type: mongoose.Schema.Types.ObjectId, ref: 'Device', required: true },
  level: { type: Number, required: true },
  timestamp: { type: Date, default: Date.now, index: true }
}));

module.exports = (app, auth, client) => {
  app.post('/api/devices/:id/command', auth, async (req, res) => {
    try {
      const level = (req.body || {}).level;
      if (!Number.isInteger(level) || level < 0 || level > 100)
        return res.status(400).json({ error: 'level must be 0-100' });
      if (!mongoose.isValidObjectId(req.params.id))
        return res.status(400).json({ error: 'invalid id' });
      const device = await Device.findById(req.params.id);
      if (!device) return res.status(404).json({ error: 'device not found' });
      if (req.user.role !== 'ADMIN' && !device.allowedUsers.some((u) => u.equals(req.user.id)))
        return res.status(403).json({ error: 'forbidden' });
      if (!client.connected)
        return res.status(503).json({ error: 'MQTT offline' });

      client.publish(process.env.BASE_TOPIC + '/cmd',
        JSON.stringify({ led: device.led, level }), { qos: 1 });
      device.level = level;
      await device.save();
      await CommandLog.create({ user: req.user.id, device: device._id, level });
      res.json({ sent: true, led: device.led, level });
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: 'server error' });
    }
  });

  app.get('/api/commands', auth, async (req, res) => {
    try {
      const filter = req.user.role === 'ADMIN' ? {} : { user: req.user.id };
      res.json(await CommandLog.find(filter).sort({ timestamp: -1 }).limit(50));
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: 'server error' });
    }
  });
};