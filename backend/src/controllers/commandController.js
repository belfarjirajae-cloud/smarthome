const Room = require('../models/Room');
const Command = require('../models/Command');
const Device = require('../models/Device');
const mqttClient = require('../mqtt/mqttClient');

const sendCommand = async (req, res) => {
    try {
        const { deviceId, action } = req.body;

        if (!deviceId || !['ON', 'OFF'].includes(action)) {
            return res.status(400).json({
                success: false,
                message: 'deviceId et action ON/OFF sont obligatoires'
            });
        }

        const device = await Device.findOne({ deviceId });

        if (!device) {
            return res.status(404).json({
                success: false,
                message: 'Appareil introuvable'
            });
        }

        if (device.type !== 'LED') {
            return res.status(400).json({
                success: false,
                message: 'Les commandes sont réservées aux LED'
            });
        }
        if (req.user.role !== 'ADMIN' &&
        !(await Room.exists({ _id: device.room, assignedUsers: req.user.id }))) {
        return res.status(403).json({ success: false, message: 'Accès refusé' });
       }
        const command = await Command.create({
            device: device._id,
            user: req.user.id,
            action,
            status: 'pending'
        });

        if (!mqttClient.connected) {
            command.status = 'failed';
            await command.save();

            return res.status(503).json({
                success: false,
                message: 'Connexion MQTT indisponible',
                data: command
            });
        }

        const topic = `${process.env.MQTT_TOPIC_PREFIX}/command`;
        const payload = JSON.stringify({
            deviceId: device.deviceId,
            action,
            timestamp: new Date().toISOString()
        });

        mqttClient.publish(topic, payload, { qos: 1 }, async (error) => {
            if (error) {
                command.status = 'failed';
            } else {
                command.status = 'sent';
            }

            await command.save();
        });

        return res.status(202).json({
            success: true,
            message: 'Commande envoyée',
            data: command
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

module.exports = { sendCommand };
