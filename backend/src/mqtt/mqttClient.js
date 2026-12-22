const mqtt = require('mqtt');
require('dotenv').config();

const client = mqtt.connect(process.env.MQTT_URL, {
    username: process.env.MQTT_USERNAME,
    password: process.env.MQTT_PASSWORD
});

client.on('connect', () => {
    console.log('Connexion à Mosquitto réussie !');
});

client.on('error', (error) => {
    console.error('Erreur MQTT :', error.message);
});

client.on('reconnect', () => {
    console.log('Reconnexion à Mosquitto...');
});

module.exports = client;