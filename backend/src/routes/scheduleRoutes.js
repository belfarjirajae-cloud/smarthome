const router = require('express').Router();
const Schedule = require('../models/Schedule');
const verifyToken = require('../middleware/authMiddleware');
const verifyRole = require('../middleware/roleMiddleware');

router.use(verifyToken, verifyRole('ADMIN'));

const handle = (fn) => async (req, res) => {
    try {
        res.json({ success: true, data: await fn(req) });
    } catch (error) {
        res.status(400).json({ success: false, message: error.message });
    }
};

router.get('/', handle(() => Schedule.find().populate('scenario', 'name').sort('time')));

router.post('/', handle(({ body }) =>
    Schedule.create({ scenario: body.scenario, time: body.time, days: body.days })));

router.put('/:id', handle(({ params, body }) =>
    Schedule.findByIdAndUpdate(params.id, { isActive: body.isActive === true }, { new: true })));

module.exports = router;