require('dotenv').config();
const mongoose = require('mongoose');
const Scenario = require('./src/models/Scenario');

async function run() {
    await mongoose.connect(process.env.MONGODB_URI);
    const list = [
        ['Présence', 'Toutes les lampes allumées', 'ALL_ON'],
        ['Nuit', 'Une seule lampe allumée', 'FIRST_ON'],
        ['Absence', 'Toutes les lampes éteintes', 'ALL_OFF']
    ];
    for (const [name, description, action] of list) {
        await Scenario.updateOne({ name }, { name, description, action, trigger: 'MANUAL' }, { upsert: true });
    }
    console.log('OK');
    await mongoose.disconnect();
}
run().catch((e) => console.log(e.message));
