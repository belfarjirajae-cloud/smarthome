
const express = require('express');
const router = express.Router();

const roomController = require('../controllers/roomController');
const verifyToken = require('../middleware/authMiddleware');
const verifyRole = require('../middleware/roleMiddleware');

// Toutes les routes nécessitent une authentification
router.use(verifyToken);

// Récupérer les chambres
router.get('/', roomController.getRooms);

// Créer une chambre (ADMIN)
router.post('/', verifyRole('ADMIN'), roomController.createRoom);

// Modifier une chambre (ADMIN)
router.put('/:id', verifyRole('ADMIN'), roomController.updateRoom);

// Supprimer une chambre (ADMIN)
router.delete('/:id', verifyRole('ADMIN'), roomController.deleteRoom);

module.exports = router;
