const mongoose = require('mongoose');

const scheduleSchema = new mongoose.Schema({
    scenario: { type: mongoose.Schema.Types.ObjectId, ref: 'Scenario', required: true },
    time: { type: String, required: true, match: /^([01]\d|2[0-3]):[0-5]\d$/ },
    days: {
        type: [{ type: Number, min: 0, max: 6 }],   // 0 = dimanche
        validate: [(d) => d.length > 0, 'Choisir au moins un jour']
    },
    isActive: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('Schedule', scheduleSchema);