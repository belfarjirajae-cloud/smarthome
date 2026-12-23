const mongoose = require('mongoose');

const tankSchema = new mongoose.Schema({
    level: {
        type: Number,
        required: true,
        min: 0,
        max: 100
    },

    volume: {
        type: Number,
        required: true,
        min: 0
    },

    status: {
        type: String,
        enum: ['Normal', 'Low', 'Critical', 'Full'],
        default: 'Normal'
    },

    deviceId: {
        type: String
    },

    timestamp: {
        type: Date
    },

    source: {
        type: String,
        enum: ['real', 'simulated']
    },

    date: {
        type: Date,
        default: Date.now
    }
});

const Tank = mongoose.model('Tank', tankSchema);

module.exports = Tank;