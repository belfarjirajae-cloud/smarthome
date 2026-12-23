
require('dotenv').config();
const mqtt = require('mqtt');

const client = mqtt.connect(process.env.MQTT_URL, {
    username: process.env.MQTT_USERNAME,
    password: process.env.MQTT_PASSWORD
});

client.on('connect', () => {
    console.log('Connecté au broker MQTT');

    const topic = `${process.env.MQTT_TOPIC_PREFIX}/telemetry`;

    const message = {
        deviceId: 'DOOR_01',
        state: 'OPEN',
        source: 'simulated',
        timestamp: new Date().toISOString()
    };

    client.publish(topic, JSON.stringify(message), { qos: 1 }, (error) => {
        if (error) {
            console.error('Erreur:', error.message);
        } else {
            console.log('Simulation ouverture de porte envoyée !');
        }

        client.end();
    });
});

client.on('error', (error) => {
    console.error('Erreur MQTT:', error.message);
    client.end();
});
