const express = require('express');
const router = express.Router();

const alertController = require('../controllers/alertController');
const verifyToken = require('../middleware/authMiddleware');
const verifyRole = require('../middleware/roleMiddleware');

router.use(verifyToken);

router.get('/', alertController.getAlerts);
router.patch('/:id/read', alertController.markAlertAsRead);

module.exports = router;