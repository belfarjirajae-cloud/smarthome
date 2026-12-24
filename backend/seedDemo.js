require('dotenv').config();
const mongoose = require('mongoose');
const Room = require('./src/models/Room');
const Device = require('./src/models/Device');

async function run() {
    await mongoose.connect(process.env.MONGODB_URI);
    const room = await Room.findOne({ name: 'Salon' }) || await Room.create({ name: 'Salon' });
    for (const n of [1, 2, 3]) {
        await Device.updateOne({ deviceId: 'led' + n },
            { name: 'Lampe ' + n, type: 'LED', room: room._id }, { upsert: true });
    }
    console.log('OK: Salon + 3 LEDs');
    await mongoose.disconnect();
}
run().catch((e) => console.log('Erreur:', e.message));