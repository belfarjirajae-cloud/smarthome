

const mongoose = require('mongoose');

const scenarioSchema = new mongoose.Schema({

    name: {
        type: String,
        required: true,
        trim: true
    },

    description: {
        type: String,
        trim: true
    },

    trigger: {
        type: String,
        required: true
    },

    action: {
        type: String,
        required: true
    },

    duration: {
        type: Number,
        default: 30,
        min: 0
    },

    isActive: {
        type: Boolean,
        default: true
    }

}, { timestamps: true });

const Scenario = mongoose.model('Scenario', scenarioSchema);

module.exports = Scenario;
