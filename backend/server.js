
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const dotenv = require('dotenv');

const Tank = require('./src/models/Tank');
const authRoutes = require('./src/routes/authRoutes');
const verifyToken = require('./src/middleware/authMiddleware');
const verifyRole = require('./src/middleware/roleMiddleware');
const mqttClient = require('./src/mqtt/mqttClient');
require('./src/mqtt/mqttHandler');
dotenv.config();

const app = express();
console.log("FICHIER SERVER.JS :", __filename);
// ===============================
// MIDDLEWARES
// ===============================
app.use(cors());
app.use(express.json());

// ===============================
// ROUTES D'AUTHENTIFICATION
// ===============================
app.use((req, res, next) => {
    console.log("REQUETE RECUE :", req.method, req.originalUrl);
    next();
});
app.use('/api/auth', authRoutes);

// ===============================
// ROUTE PRINCIPALE
// ===============================
app.get('/', (req, res) => {
    res.send('Bienvenue dans Smart Water Tank API');
});

// ===============================
// ROUTE DE TEST
// ===============================
app.get('/api/status', (req, res) => {
    res.json({
        success: true,
        message: 'Smart Water Tank fonctionne correctement',
        status: 'active'
    });
});

// ===============================
// ROUTE PROTEGEE PAR JWT
// ===============================
app.get('/api/profile', verifyToken, (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Accès autorisé',
        user: req.user
    });
});

// ===============================
// ROUTE RESERVEE A ADMIN
// ===============================
app.get('/api/admin', verifyToken, verifyRole('ADMIN'), (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Bienvenue dans l’espace administrateur',
        user: req.user
    });
});
// ===============================
// AJOUTER UNE MESURE
// ===============================
app.post('/api/tank', verifyToken, verifyRole('ADMIN'), async (req, res) => {
    try {
        const { level, volume, status } = req.body;

        if (level === undefined || volume === undefined || !status) {
            return res.status(400).json({
                success: false,
                message: 'Tous les champs sont obligatoires'
            });
        }

        if (level < 0 || level > 100 || volume < 0) {
            return res.status(400).json({
                success: false,
                message: 'Niveau ou volume invalide'
            });
        }

        const newTank = new Tank({
            level,
            volume,
            status
        });

        const savedTank = await newTank.save();

        res.status(201).json({
            success: true,
            message: 'Mesure enregistrée avec succès',
            data: savedTank
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});
// ===============================
// RECUPERER TOUTES LES MESURES
// ===============================
app.get('/api/tank', verifyToken, async (req, res) => {    try {
        const tanks = await Tank.find().sort({ date: -1 });

        res.status(200).json({
            success: true,
            data: tanks
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});
// ===============================
// MODIFIER UNE MESURE
// ===============================
app.put('/api/tank/:id', verifyToken, verifyRole('ADMIN'), async (req, res) => {
    try {
        const updatedTank = await Tank.findByIdAndUpdate(
            req.params.id,
            req.body,
            {
                new: true,
                runValidators: true
            }
        );

        if (!updatedTank) {
            return res.status(404).json({
                success: false,
                message: 'Réservoir introuvable'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Mesure modifiée avec succès',
            data: updatedTank
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// ===============================
// SUPPRIMER UNE MESURE
// ===============================
app.delete('/api/tank/:id', verifyToken, verifyRole('ADMIN'), async (req, res) => {
    try {
        const deletedTank = await Tank.findByIdAndDelete(req.params.id);

        if (!deletedTank) {
            return res.status(404).json({
                success: false,
                message: 'Réservoir introuvable'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Mesure supprimée avec succès',
            data: deletedTank
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});
// ===============================
// COMMANDER LA LED DE L'ESP32
// ===============================
console.log("ROUTE LED CHARGÉE");

app.post('/api/tank/led', verifyToken, verifyRole('ADMIN'), (req, res) => {
    try {
        const { state } = req.body;

        if (!['ON', 'OFF'].includes(state)) {
            return res.status(400).json({
                success: false,
                message: 'La commande doit être ON ou OFF'
            });
        }

        const topic = 'kit-esp32/03/A/team03/command';

        const message = JSON.stringify({
            deviceId: 'ESP32_01',
            command: 'LED',
            state: state
        });

        mqttClient.publish(topic, message, { qos: 1 }, (error) => {
            if (error) {
                return res.status(500).json({
                    success: false,
                    message: 'Erreur lors de l’envoi de la commande MQTT'
                });
            }

            res.status(200).json({
                success: true,
                message: `Commande LED ${state} envoyée`,
                data: {
                    deviceId: 'ESP32_01',
                    state: state
                }
            });
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// ===============================
// CONNEXION MONGODB
// ===============================
const PORT = process.env.PORT || 5000;

mongoose.connect(process.env.MONGODB_URI)
    .then(() => {
        console.log('Connexion à MongoDB réussie');

        app.listen(PORT, () => {
            console.log(`Serveur démarré sur le port ${PORT}`);
        });
    })
    .catch((error) => {
        console.error('Erreur de connexion à MongoDB :', error.message);
    });
