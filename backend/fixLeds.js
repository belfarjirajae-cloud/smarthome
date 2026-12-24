require('dotenv').config();
const mongoose = require('mongoose');
const Room = require('./src/models/Room');
const Device = require('./src/models/Device');
const Scenario = require('./src/models/Scenario');

async function run() {
    await mongoose.connect(process.env.MONGODB_URI);
    const room = await Room.findOne({ name: 'Salon' });
    await Device.updateOne({ deviceId: 'led1' },
        { name: 'Lampe 1', type: 'LED', room: room._id }, { upsert: true });
    await Device.deleteOne({ deviceId: 'led3' });
    await Scenario.deleteOne({ name: 'Porte ouverte' });
    console.log('OK');
    await mongoose.disconnect();
}
run().catch((e) => console.log(e.message));