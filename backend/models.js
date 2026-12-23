const mongoose = require('mongoose');
const { Schema, model } = mongoose;

const measureSchema = new Schema({
  deviceId: { type: String, required: true },
  timestamp: { type: Date, required: true },
  source: { type: String, enum: ['real', 'simulated'], required: true },
  temperature: { type: Number, required: true, min: -40, max: 100 }
});
measureSchema.index({ deviceId: 1, timestamp: -1 });

const userSchema = new Schema({
  email: { type: String, required: true, unique: true, lowercase: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['ADMIN', 'USER'], default: 'USER' }
});

const roomSchema = new Schema({
  name: { type: String, required: true, unique: true, trim: true }
});

const deviceSchema = new Schema({
  name: { type: String, required: true, trim: true },
  room: { type: Schema.Types.ObjectId, ref: 'Room', required: true },
  led: { type: Number, required: true, unique: true, min: 0, max: 2 },
  level: { type: Number, default: 0, min: 0, max: 100 },
  allowedUsers: [{ type: Schema.Types.ObjectId, ref: 'User' }]
});

exports.Measure = model('Measure', measureSchema);
exports.User = model('User', userSchema);
exports.Room = model('Room', roomSchema);
exports.Device = model('Device', deviceSchema);