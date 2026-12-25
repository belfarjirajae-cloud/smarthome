const mqttClient = require('./mqttClient');
const Device = require('../models/Device');
const Scenario = require('../models/Scenario');
const Command = require('../models/Command');
const Alert = require('../models/Alert');

require('dotenv').config();

const prefix = process.env.MQTT_TOPIC_PREFIX;
const telemetryTopic = `${prefix}/telemetry`;
const commandTopic = `${prefix}/command`;

const automationTimers = new Map();

mqttClient.on('connect', () => {
    mqttClient.subscribe(telemetryTopic, (err) => {
        if (err) console.error('Erreur abonnement MQTT :', err.message);
        else console.log('Abonnement MQTT réussi :', telemetryTopic);
    });
});

async function publishCommand(device, action) {
    const command = await Command.create({ device: device._id, action, status: 'pending' });
    if (!mqttClient.connected) {
        command.status = 'failed';
        await command.save();
        return;
    }
    const payload = JSON.stringify({ deviceId: device.deviceId, action, timestamp: new Date().toISOString() });
    mqttClient.publish(commandTopic, payload, { qos: 1 }, async (error) => {
        command.status = error ? 'failed' : 'sent';
        await command.save().catch(() => {});
    });
}

async function executeDoorAutomation(sensor) {
    const scenario = await Scenario.findOne({ trigger: 'DOOR_OPEN', action: 'LED_ON', isActive: true });
    if (!scenario) return;

    const leds = await Device.find({ type: 'LED', room: sensor.room });
    const key = sensor.room.toString();
    clearTimeout(automationTimers.get(key));

    for (const led of leds) await publishCommand(led, 'ON');
    automationTimers.set(key, setTimeout(async () => {
        for (const led of leds) await publishCommand(led, 'OFF');
        automationTimers.delete(key);
    }, scenario.duration * 1000));
}

mqttClient.on('message', async (receivedTopic, message) => {
    if (receivedTopic !== telemetryTopic) return;
    try {
        const data = JSON.parse(message.toString());
        if (
            typeof data.deviceId !== 'string' ||
            !['ON', 'OFF', 'OPEN', 'CLOSED'].includes(data.state) ||
            !['real', 'simulated'].includes(data.source)
        ) {
            return console.log('Données MQTT invalides :', data);
        }

        // الحالة القديمة قبل التحديث، باش ما نعاودوش نخلقو تنبيه كل heartbeat
        const previous = await Device.findOne({ deviceId: data.deviceId }).select('state');

        const device = await Device.findOneAndUpdate(
            { deviceId: data.deviceId },
            {
                state: data.state,
                lastSeen: new Date(),
                source: data.source,
                connectionStatus: 'online',
                ...(Number.isInteger(data.level) && data.level >= 0 && data.level <= 100 && { level: data.level })
            },
            { returnDocument: 'after', runValidators: true }
        );
        if (!device) return console.log('Appareil introuvable :', data.deviceId);
        console.log('Recu :', data.deviceId, data.state);

        if (device.type === 'SENSOR' && data.state === 'OPEN') {
            // تنبيه غير ملي الباب كيتحل من جديد
            if (previous?.state !== 'OPEN') {
                await Alert.create({
                    device: device._id,
                    type: 'WARNING',
                    message: 'Porte ouverte'
                });
                console.log('Alerte créée : Porte ouverte');
            }
            await executeDoorAutomation(device);
        }
    } catch (error) {
        console.error('Erreur traitement MQTT :', error.message);
    }
});