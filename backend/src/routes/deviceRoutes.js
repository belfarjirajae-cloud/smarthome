const express = require('express');
const router = express.Router();

const deviceController = require('../controllers/deviceController');
const verifyToken = require('../middleware/authMiddleware');
const verifyRole = require('../middleware/roleMiddleware');

router.use(verifyToken);

// Consulter les appareils
router.get('/', deviceController.getDevices);

// Ajouter un appareil
router.post('/', verifyRole('ADMIN'), deviceController.createDevice);

// Modifier un appareil
router.put('/:id', verifyRole('ADMIN'), deviceController.updateDevice);

// Supprimer un appareil
router.delete('/:id', verifyRole('ADMIN'), deviceController.deleteDevice);

module.exports = router;