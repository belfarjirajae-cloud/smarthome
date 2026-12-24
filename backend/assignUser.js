require('dotenv').config();
const mongoose = require('mongoose');
const Room = require('./src/models/Room');
const User = require('./src/models/User');

async function run() {
    await mongoose.connect(process.env.MONGODB_URI);
    const user = await User.findOne({ email: process.argv[2] });
    if (!user) console.log('Utilisateur introuvable');
    else {
        const r = await Room.updateOne({ name: 'Salon' }, { $addToSet: { assignedUsers: user._id } });
        console.log(r.matchedCount ? 'OK' : 'Salon introuvable');
    }
    await mongoose.disconnect();
}
run().catch((e) => console.log(e.message));