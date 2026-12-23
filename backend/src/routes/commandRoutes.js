
const express = require('express');
const router = express.Router();

const verifyToken = require('../middleware/authMiddleware');
const verifyRole = require('../middleware/roleMiddleware');
const { sendCommand } = require('../controllers/commandController');

router.use(verifyToken);

// Envoyer une commande à une LED
router.post('/', verifyRole('ADMIN'), sendCommand);

module.exports = router;
