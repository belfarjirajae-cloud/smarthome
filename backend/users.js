const bcrypt = require('bcrypt');
const { User, Device } = require('./models');

module.exports = (app, auth, adminOnly) => {
  const handle = (fn) => async (req, res) => {
    try { await fn(req, res); }
    catch (e) {
      if (e.code === 11000) return res.status(409).json({ error: 'email already used' });
      if (e.name === 'ValidationError' || e.name === 'CastError')
        return res.status(400).json({ error: e.message });
      console.error(e);
      res.status(500).json({ error: 'server error' });
    }
  };

  app.get('/api/users', auth, adminOnly, handle(async (req, res) => {
    res.json(await User.find({}, '-passwordHash'));
  }));

  app.post('/api/users', auth, adminOnly, handle(async (req, res) => {
    const { email, password, role } = req.body || {};
    if (typeof email !== 'string' || !email.includes('@') ||
        typeof password !== 'string' || password.length < 8)
      return res.status(400).json({ error: 'valid email and password (8+) required' });
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ email, passwordHash, role });
    res.status(201).json({ _id: user.id, email: user.email, role: user.role });
  }));

  app.put('/api/users/:id', auth, adminOnly, handle(async (req, res) => {
    if (req.params.id === req.user.id)
      return res.status(400).json({ error: 'cannot change yourself' });
    const { role } = req.body || {};
    if (!['ADMIN', 'USER'].includes(role))
      return res.status(400).json({ error: 'role must be ADMIN or USER' });
    const user = await User.findByIdAndUpdate(req.params.id, { role },
      { returnDocument: 'after' }).select('-passwordHash');
    user ? res.json(user) : res.status(404).json({ error: 'not found' });
  }));

  app.delete('/api/users/:id', auth, adminOnly, handle(async (req, res) => {
    if (req.params.id === req.user.id)
      return res.status(400).json({ error: 'cannot delete yourself' });
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ error: 'not found' });
    await Device.updateMany({}, { $pull: { allowedUsers: user._id } });
    res.json({ deleted: true });
  }));

  app.post('/api/devices/:id/users', auth, adminOnly, handle(async (req, res) => {
    const { userId } = req.body || {};
    if (!userId || !(await User.exists({ _id: userId })))
      return res.status(404).json({ error: 'user not found' });
    const device = await Device.findByIdAndUpdate(req.params.id,
      { $addToSet: { allowedUsers: userId } }, { returnDocument: 'after' });
    device ? res.json(device) : res.status(404).json({ error: 'device not found' });
  }));

  app.get('/api/my-devices', auth, handle(async (req, res) => {
    const filter = req.user.role === 'ADMIN' ? {} : { allowedUsers: req.user.id };
    res.json(await Device.find(filter).select('-allowedUsers').populate('room', 'name'));
  }));
};