const { Room, Device } = require('./models');

module.exports = (app, auth, adminOnly) => {
  const handle = (fn) => async (req, res) => {
    try {
      await fn(req, res);
    } catch (e) {
      if (e.code === 11000) return res.status(409).json({ error: 'led already used' });
      if (e.name === 'ValidationError' || e.name === 'CastError')
        return res.status(400).json({ error: e.message });
      console.error(e);
      res.status(500).json({ error: 'server error' });
    }
  };

  app.get('/api/devices', auth, adminOnly, handle(async (req, res) => {
    res.json(await Device.find().populate('room', 'name'));
  }));

  app.post('/api/devices', auth, adminOnly, handle(async (req, res) => {
    const { name, room, led } = req.body || {};
    if (typeof name !== 'string' || !name.trim() || !room || led === undefined)
      return res.status(400).json({ error: 'name, room, led required' });
    if (!(await Room.exists({ _id: room })))
      return res.status(404).json({ error: 'room not found' });
    res.status(201).json(await Device.create({ name, room, led }));
  }));

  app.put('/api/devices/:id', auth, adminOnly, handle(async (req, res) => {
    const { name, room } = req.body || {};
    if (room && !(await Room.exists({ _id: room })))
      return res.status(404).json({ error: 'room not found' });
    const device = await Device.findByIdAndUpdate(
      req.params.id, { name, room }, { new: true, runValidators: true });
    if (!device) return res.status(404).json({ error: 'device not found' });
    res.json(device);
  }));

  app.delete('/api/devices/:id', auth, adminOnly, handle(async (req, res) => {
    const device = await Device.findByIdAndDelete(req.params.id);
    if (!device) return res.status(404).json({ error: 'device not found' });
    res.json({ deleted: true });
  }));
};