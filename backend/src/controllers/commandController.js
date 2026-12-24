const Room = require('../models/Room');
const Command = require('../models/Command');
const Device = require('../models/Device');
const mqttClient = require('../mqtt/mqttClient');

const fail = (res, status, message) => res.status(status).json({ success: false, message });

const sendCommand = async (req, res) => {
    try {
        let { deviceId, action, level } = req.body;

        if (level !== undefined) {
            if (!Number.isInteger(level) || level < 0 || level > 100) {
                return fail(res, 400, 'level doit être un entier entre 0 et 100');
            }
            action = level > 0 ? 'ON' : 'OFF';
        }
        if (typeof deviceId !== 'string' || !['ON', 'OFF'].includes(action)) {
            return fail(res, 400, 'deviceId et action ON/OFF sont obligatoires');
        }
        if (level === undefined) level = action === 'ON' ? 100 : 0;

        const device = await Device.findOne({ deviceId });
        if (!device) return fail(res, 404, 'Appareil introuvable');
        if (device.type !== 'LED') return fail(res, 400, 'Les commandes sont réservées aux LED');
        if (req.user.role !== 'ADMIN' &&
            !(await Room.exists({ _id: device.room, assignedUsers: req.user.id }))) {
            return fail(res, 403, 'Accès refusé');
        }
        if (!mqttClient.connected) return fail(res, 503, 'Connexion MQTT indisponible');

        const command = await Command.create({ device: device._id, user: req.user.id, action, level });
        const payload = JSON.stringify({ deviceId, action, level, timestamp: new Date().toISOString() });
        mqttClient.publish(`${process.env.MQTT_TOPIC_PREFIX}/command`, payload, { qos: 1 }, async (error) => {
            command.status = error ? 'failed' : 'sent';
            await command.save().catch(() => {});
        });

        res.status(202).json({ success: true, data: command });
    } catch (error) {
        fail(res, 500, error.message);
    }
};

module.exports = { sendCommand };