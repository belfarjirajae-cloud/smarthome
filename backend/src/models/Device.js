
const mongoose = require('mongoose');

const deviceSchema = new mongoose.Schema({

    name: {
        type: String,
        required: true,
        trim: true
    },

    deviceId: {
        type: String,
        required: true,
        unique: true
    },

    type: {
        type: String,
        enum: ['LED', 'SENSOR'],
        required: true
    },

    state: {
    type: String,
    enum: ['ON', 'OFF', 'OPEN', 'CLOSED'],
    default: 'OFF'
},

lastSeen: {
    type: Date,
    default: null
},

source: {
    type: String,
    enum: ['real', 'simulated'],
    default: 'simulated'
},
    level: {
        type: Number,
        min: 0,
        max: 100,
        default: 0
    },

    connectionStatus: {
        type: String,
        enum: ['online', 'offline'],
        default: 'offline'
    },

    room: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Room',
        required: true
    }

}, { timestamps: true });

const Device = mongoose.model('Device', deviceSchema);

module.exports = Device;
