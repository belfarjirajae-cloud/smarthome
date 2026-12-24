
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');

const authRoutes = require('./src/routes/authRoutes');
const roomRoutes = require('./src/routes/roomRoutes');
const deviceRoutes = require('./src/routes/deviceRoutes');
const scenarioRoutes = require('./src/routes/scenarioRoutes');
const alertRoutes = require('./src/routes/alertRoutes');
const commandRoutes = require('./src/routes/commandRoutes');
const scheduleRoutes = require('./src/routes/scheduleRoutes');
const verifyToken = require('./src/middleware/authMiddleware');
const verifyRole = require('./src/middleware/roleMiddleware');

require('./src/mqtt/mqttHandler');

const app = express();

// Middlewares
app.use(cors());
app.use(express.json());

app.use((req, res, next) => {
    if (req.method !== 'GET') console.log('REQUETE :', req.method, req.originalUrl);
    next();
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/rooms', roomRoutes);
app.use('/api/devices', deviceRoutes);
app.use('/api/scenarios', scenarioRoutes);
app.use('/api/alerts', alertRoutes);
app.use('/api/commands', commandRoutes);
app.use('/api/schedules', scheduleRoutes);
require('./src/scheduler');
// Route principale
app.get('/', (req, res) => {
    res.send('Bienvenue dans Smart Home API');
});

// Test
app.get('/api/status', (req, res) => {
    res.json({
        success: true,
        message: 'Smart Home fonctionne correctement',
        status: 'active'
    });
});

// Profile
app.get('/api/profile', verifyToken, (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Accès autorisé',
        user: req.user
    });
});

// Admin
app.get('/api/admin', verifyToken, verifyRole('ADMIN'), (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Bienvenue dans l’espace administrateur',
        user: req.user
    });
});

// Connexion MongoDB
const PORT = process.env.PORT || 5000;

mongoose.connect(process.env.MONGODB_URI)
    .then(() => {
        console.log('Connexion à MongoDB réussie');

        app.listen(PORT, () => {
            console.log(`Smart Home démarré sur le port ${PORT}`);
        });
    })
    .catch((error) => {
        console.error('Erreur MongoDB :', error.message);
    });