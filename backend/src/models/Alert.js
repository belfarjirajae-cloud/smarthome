
const mongoose = require('mongoose');

const alertSchema = new mongoose.Schema({

    device: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Device'
    },

    message: {
        type: String,
        required: true
    },

    type: {
        type: String,
        enum: ['OFFLINE', 'WARNING', 'ERROR'],
        required: true
    },

    isRead: {
        type: Boolean,
        default: false
    },

    timestamp: {
        type: Date,
        default: Date.now
    }

}, { timestamps: true });

const Alert = mongoose.model('Alert', alertSchema);

module.exports = Alert;

