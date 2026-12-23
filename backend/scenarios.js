const mongoose = require('mongoose');
const { Device } = require('./models');

const Scenario = mongoose.model('Scenario', new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  time: { type: String, match: /^([01]\d|2[0-3]):[0-5]\d$/ },
  actions: [{
    device: { type: mongoose.Schema.Types.ObjectId, ref: 'Device', required: true },
    level: { type: Number, required: true, min: 0, max: 100 }
  }]
}));

module.exports = (app, auth, adminOnly, client) => {
  async function run(scenario, userId) {
    if (!client.connected) throw new Error('MQTT offline');
    const CommandLog = mongoose.model('CommandLog');
    for (const { device, level } of scenario.actions) {
      const d = await Device.findByIdAndUpdate(device, { level });
      if (!d) continue;
      client.publish(process.env.BASE_TOPIC + '/cmd',
        JSON.stringify({ led: d.led, level }), { qos: 1 });
      if (userId) await CommandLog.create({ user: userId, device, level });
    }
  }

  const handle = (fn) => async (req, res) => {
    try { await fn(req, res); }
    catch (e) { res.status(400).json({ error: e.message }); }
  };

  app.get('/api/scenarios', auth, adminOnly, handle(async (req, res) => {
    res.json(await Scenario.find());
  }));
  app.post('/api/scenarios', auth, adminOnly, handle(async (req, res) => {
    res.status(201).json(await Scenario.create(req.body));
  }));
  app.put('/api/scenarios/:id', auth, adminOnly, handle(async (req, res) => {
    const s = await Scenario.findByIdAndUpdate(req.params.id, req.body,
      { new: true, runValidators: true });
    s ? res.json(s) : res.status(404).json({ error: 'not found' });
  }));
  app.delete('/api/scenarios/:id', auth, adminOnly, handle(async (req, res) => {
    const s = await Scenario.findByIdAndDelete(req.params.id);
    s ? res.json({ deleted: true }) : res.status(404).json({ error: 'not found' });
  }));
  app.post('/api/scenarios/:id/run', auth, adminOnly, handle(async (req, res) => {
    const s = await Scenario.findById(req.params.id);
    if (!s) return res.status(404).json({ error: 'not found' });
    await run(s, req.user.id);
    res.json({ done: true });
  }));

  let last = '';
  setInterval(async () => {
    const now = new Date().toTimeString().slice(0, 5);
    if (now === last) return;
    last = now;
    try {
      for (const s of await Scenario.find({ time: now })) await run(s);
    } catch (e) { console.log('Schedule:', e.message); }
  }, 10000);
};