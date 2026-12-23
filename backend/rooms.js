const { Room } = require('./models');

module.exports = (app, auth, adminOnly) => {
  app.get('/api/rooms', auth, adminOnly, async (req, res) => {
    res.json(await Room.find());
  });

  app.post('/api/rooms', auth, adminOnly, async (req, res) => {
    const name = (req.body || {}).name;
    if (typeof name !== 'string' || !name.trim())
      return res.status(400).json({ error: 'name required' });
    try {
      res.status(201).json(await Room.create({ name }));
    } catch (e) {
      if (e.code === 11000)
        return res.status(409).json({ error: 'room already exists' });
      throw e;
    }
  });
};