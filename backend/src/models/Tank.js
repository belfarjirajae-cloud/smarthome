
const mongoose = require('mongoose');

// Création du schéma du réservoir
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

    date: {
        type: Date,
        default: Date.now
    }

});

// Création du modèle Tank
const Tank = mongoose.model('Tank', tankSchema);

module.exports = Tank;
