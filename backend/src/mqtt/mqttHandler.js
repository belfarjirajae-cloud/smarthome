const mqttClient = require('./mqttClient');
const Device = require('../models/Device');
require('dotenv').config();

const topic = `${process.env.MQTT_TOPIC_PREFIX}/telemetry`;

mqttClient.on('connect', () => {
    mqttClient.subscribe(topic, (err) => {
        if (err) {
            console.error('Erreur abonnement MQTT :', err.message);
        } else {
            console.log('Abonnement MQTT réussi :', topic);
        }
    });
});

mqttClient.on('message', async (receivedTopic, message) => {
    if (receivedTopic !== topic) return;

    try {
        const data = JSON.parse(message.toString());

        console.log('Données Smart Home reçues :', data);

        const validStates = ['ON', 'OFF', 'OPEN', 'CLOSED'];

        if (
            !data.deviceId ||
            typeof data.deviceId !== 'string' ||
            !validStates.includes(data.state) ||
            !['real', 'simulated'].includes(data.source) ||
            isNaN(Date.parse(data.timestamp))
        ) {
            console.log('Données MQTT invalides : message ignoré.');
            return;
        }

        const device = await Device.findOneAndUpdate(
            { deviceId: data.deviceId },
            {
                state: data.state,
                lastSeen: new Date(data.timestamp),
                source: data.source,
                connectionStatus: 'online'
            },
            { new: true, runValidators: true }
        );

        if (!device) {
            console.log('Appareil introuvable :', data.deviceId);
            return;
        }

        console.log('Appareil mis à jour :', device.name);

    } catch (error) {
        console.error('Erreur traitement MQTT :', error.message);
    }
});