const mongoose = require('mongoose');

const roomSchema = new mongoose.Schema({

    name: {
        type: String,
        required: true,
        trim: true
    },

    description: {
        type: String,
        trim: true
    },

    assignedUsers: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }]

}, { timestamps: true });

const Room = mongoose.model('Room', roomSchema);

module.exports = Room;