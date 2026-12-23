const mongoose = require('mongoose');

const measureSchema = new mongoose.Schema({
  deviceId: { type: String, required: true },
  timestamp: { type: Date, required: true },
  source: { type: String, enum: ['real', 'simulated'], required: true },
  temperature: { type: Number, required: true, min: -40, max: 100 }
});
measureSchema.index({ deviceId: 1, timestamp: -1 });

const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['ADMIN', 'USER'], default: 'USER' }
});

exports.Measure = mongoose.model('Measure', measureSchema);
exports.User = mongoose.model('User', userSchema);