
const mqttClient = require('./mqttClient');
const Tank = require('../models/Tank');

const topic = 'kit-esp32/03/A/team03/telemetry';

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

        console.log('Mesure reçue :', data);

        if (
            data.level === undefined ||
            data.volume === undefined ||
            !['real', 'simulated'].includes(data.source)
        ) {
            console.log('Données MQTT invalides');
            return;
        }

     const tank = await Tank.create({
    level: data.level,
    volume: data.volume,
    status: data.status || 'Normal',
    deviceId: data.deviceId,
    timestamp: new Date(data.timestamp),
    source: data.source
});
        console.log('Mesure enregistrée dans MongoDB :', tank._id);

    } catch (error) {
        console.error('Erreur traitement MQTT :', error.message);
    }
});
