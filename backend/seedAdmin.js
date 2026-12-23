
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');
const User = require('./src/models/User');

dotenv.config();

const createAdmin = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);

        console.log('Connexion à MongoDB réussie');

        const existingAdmin = await User.findOne({
            role: 'ADMIN'
        });

        if (existingAdmin) {
            console.log('Un compte ADMIN existe déjà');
            return;
        }

        const hashedPassword = await bcrypt.hash(
            process.env.ADMIN_PASSWORD,
            10
        );

        const admin = new User({
            name: process.env.ADMIN_NAME,
            email: process.env.ADMIN_EMAIL,
            password: hashedPassword,
            role: 'ADMIN'
        });

        await admin.save();

        console.log('Compte ADMIN créé avec succès');

    } catch (error) {
        console.error('Erreur :', error.message);

    } finally {
        await mongoose.disconnect();
    }
};

createAdmin();
