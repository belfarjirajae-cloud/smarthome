const express = require('express');
const router = express.Router();

const verifyToken = require('../middleware/authMiddleware');
const { sendCommand } = require('../controllers/commandController');
const Command = require('../models/Command');

router.use(verifyToken);

router.post('/', sendCommand);

// Journal : ADMIN voit tout, USER voit ses commandes
router.get('/', async (req, res) => {
    try {
        const filter = req.user.role === 'ADMIN' ? {} : { user: req.user.id };
        const data = await Command.find(filter)
            .sort({ timestamp: -1 })
            .limit(15)
            .populate('device', 'name')
            .populate('user', 'name');
        res.json({ success: true, data });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

module.exports = router;