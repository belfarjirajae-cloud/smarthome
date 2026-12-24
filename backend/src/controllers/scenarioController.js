const Scenario = require('../models/Scenario');
const Device = require('../models/Device');
const Room = require('../models/Room');
const Command = require('../models/Command');
const mqttClient = require('../mqtt/mqttClient');

const fail = (res, status, message) => { console.log('ERREUR', status, message); return res.status(status).json({ success: false, message }); };

// Ajouter un scénario (ADMIN seulement)
exports.createScenario = async (req, res) => {
    try {
        const { name, description, trigger, action, duration } = req.body;
        if (!name || !trigger || !action) {
            return fail(res, 400, 'Les champs obligatoires sont manquants');
        }
        const scenario = await Scenario.create({ name, description, trigger, action, duration });
        res.status(201).json({ success: true, data: scenario });
    } catch (error) {
        fail(res, 500, error.message);
    }
};

// Consulter les scénarios
exports.getScenarios = async (req, res) => {
    try {
        const scenarios = await Scenario.find();
        res.status(200).json({ success: true, data: scenarios });
    } catch (error) {
        fail(res, 500, error.message);
    }
};

// Modifier un scénario
exports.updateScenario = async (req, res) => {
    try {
        const scenario = await Scenario.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );
        if (!scenario) return fail(res, 404, 'Scénario introuvable');
        res.status(200).json({ success: true, data: scenario });
    } catch (error) {
        fail(res, 500, error.message);
    }
};

// Supprimer un scénario
exports.deleteScenario = async (req, res) => {
    try {
        const scenario = await Scenario.findByIdAndDelete(req.params.id);
        if (!scenario) return fail(res, 404, 'Scénario introuvable');
        res.status(200).json({ success: true, message: 'Scénario supprimé' });
    } catch (error) {
        fail(res, 500, error.message);
    }
};

// Lancer un scénario
exports.runScenario = async (req, res) => {
    try {
        const scenario = await Scenario.findById(req.params.id);
        if (!scenario || !scenario.isActive ||
            !['ALL_ON', 'ALL_OFF', 'FIRST_ON'].includes(scenario.action)) {
            return fail(res, 404, 'Scénario introuvable');
        }
        if (!mqttClient.connected) return fail(res, 503, 'MQTT indisponible');

        const filter = { type: 'LED' };
        if (req.user.role !== 'ADMIN') {
            const rooms = await Room.find({ assignedUsers: req.user.id });
            filter.room = { $in: rooms.map(r => r._id) };
        }
        const leds = await Device.find(filter).sort('name');
        if (!leds.length) return fail(res, 403, 'Aucune lampe autorisée');

        for (const [i, led] of leds.entries()) {
            const on = scenario.action === 'ALL_ON' || (scenario.action === 'FIRST_ON' && i === 0);
            const action = on ? 'ON' : 'OFF';
            const command = await Command.create({ device: led._id, user: req.user.id, action, status: 'pending' });
            const payload = JSON.stringify({ deviceId: led.deviceId, action, timestamp: new Date().toISOString() });
            mqttClient.publish(`${process.env.MQTT_TOPIC_PREFIX}/command`, payload, { qos: 1 }, async (error) => {
                command.status = error ? 'failed' : 'sent';
                await command.save().catch(() => {});
            });
        }
       console.log('Scenario lance :', scenario.name, leds.length, 'lampes');
        res.json({ success: true });
    } catch (error) {
        fail(res, 500, error.message);
    }
};