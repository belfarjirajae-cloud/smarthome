const mqttClient = require('./mqttClient');
const Device = require('../models/Device');
const Scenario = require('../models/Scenario');
const Command = require('../models/Command');

require('dotenv').config();

const prefix = process.env.MQTT_TOPIC_PREFIX;
const telemetryTopic = `${prefix}/telemetry`;
const commandTopic = `${prefix}/command`;

// Un minuteur par pièce
const automationTimers = new Map();

mqttClient.on('connect', () => {
    mqttClient.subscribe(telemetryTopic, (err) => {
        if (err) console.error('Erreur abonnement MQTT :', err.message);
        else console.log('Abonnement MQTT réussi :', telemetryTopic);
    });
});

// Envoyer une commande MQTT et enregistrer son statut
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
    console.log(`Commande ${action} envoyée à ${device.deviceId}`);
}

// Porte ouverte -> toutes les LED de la pièce ON -> attendre -> OFF
async function executeDoorAutomation(sensor) {
    const scenario = await Scenario.findOne({ trigger: 'DOOR_OPEN', action: 'LED_ON', isActive: true });
    if (!scenario) return console.log('Aucun scénario actif trouvé.');

    const leds = await Device.find({ type: 'LED', room: sensor.room });
    const key = sensor.room.toString();
    clearTimeout(automationTimers.get(key));

    for (const led of leds) await publishCommand(led, 'ON');
    console.log(`Lampes allumées. Extinction dans ${scenario.duration} secondes.`);

    automationTimers.set(key, setTimeout(async () => {
        for (const led of leds) await publishCommand(led, 'OFF');
        automationTimers.delete(key);
        console.log("Fin de l'automatisation : lampes éteintes.");
    }, scenario.duration * 1000));
}

// Réception des données des