
const mongoose = require('mongoose');

const commandSchema = new mongoose.Schema({

    device: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Device',
        required: true
    },

    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },

    action: {
        type: String,
        enum: ['ON', 'OFF'],
        required: true
    },

    status: {
        type: String,
        enum: ['pending', 'sent', 'failed'],
        default: 'pending'
    },

    timestamp: {
        type: Date,
        default: Date.now
    }

}, { timestamps: true });

const Command = mongoose.model('Command', commandSchema);

module.exports = Command;
