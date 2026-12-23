
const mqttClient = require('./mqttClient');

const Device = require('../models/Device');
const Scenario = require('../models/Scenario');
const Command = require('../models/Command');

require('dotenv').config();

const prefix = process.env.MQTT_TOPIC_PREFIX;
const telemetryTopic = `${prefix}/telemetry`;
const commandTopic = `${prefix}/command`;

// Timers pour les automatisations
const automationTimers = new Map();

mqttClient.on('connect', () => {
    mqttClient.subscribe(telemetryTopic, (err) => {
        if (err) {
            console.error('Erreur abonnement MQTT :', err.message);
        } else {
            console.log('Abonnement MQTT réussi :', telemetryTopic);
        }
    });
});

// Envoyer une commande MQTT et enregistrer son statut
async function publishCommand(device, action) {
    const command = await Command.create({
        device: device._id,
        action,
        status: 'pending'
    });

    if (!mqttClient.connected) {
        command.status = 'failed';
        await command.save();
        return false;
    }

    const payload = JSON.stringify({
        deviceId: device.deviceId,
        action,
        timestamp: new Date().toISOString()
    });

    return new Promise((resolve) => {
        mqttClient.publish(
            commandTopic,
            payload,
            { qos: 1 },
            async (error) => {
                try {
                    command.status = error ? 'failed' : 'sent';
                    await command.save();

                    if (error) {
                        console.error('Erreur commande MQTT :', error.message);
                    } else {
                        console.log(`Commande ${action} envoyée à ${device.deviceId}`);
                    }

                    resolve(!error);
                } catch (saveError) {
                    console.error('Erreur sauvegarde commande :', saveError.message);
                    resolve(false);
                }
            }
        );
    });
}

// Automatisation : porte ouverte -> LED ON -> attendre -> LED OFF
async function executeDoorAutomation(sensor) {
    const scenario = await Scenario.findOne({
        trigger: 'DOOR_OPEN',
        action: 'LED_ON',
        isActive: true
    });

    if (!scenario) {
        console.log('Aucun scénario actif trouvé.');
        return;
    }

    const led = await Device.findOne({
        type: 'LED',
        room: sensor.room
    });

    if (!led) {
        console.log('Aucune LED trouvée dans cette pièce.');
        return;
    }

    const timerKey = led._id.toString();

    // Annuler un ancien timer si la porte s'ouvre à nouveau
    if (automationTimers.has(timerKey)) {
        clearTimeout(automationTimers.get(timerKey));
        automationTimers.delete(timerKey);
    }

    const sent = await publishCommand(led, 'ON');

    if (!sent) {
        console.log('Impossible d’allumer la LED.');
        return;
    }

    console.log(`LED allumée. Extinction dans ${scenario.duration} secondes.`);

    const timer = setTimeout(async () => {
        await publishCommand(led, 'OFF');
        automationTimers.delete(timerKey);
        console.log('Fin de l’automatisation : LED OFF.');
    }, scenario.duration * 1000);

    automationTimers.set(timerKey, timer);
}

// Réception des données des appareils
mqttClient.on('message', async (receivedTopic, message) => {
    if (receivedTopic !== telemetryTopic) return;

    try {
        const data = JSON.parse(message.toString());

        console.log('Données Smart Home reçues :', data);

        const validStates = ['ON', 'OFF', 'OPEN', 'CLOSED'];

        if (
            !data.deviceId ||
            typeof data.deviceId !== 'string' ||
            !validStates.includes(data.state) ||
            !['real', 'simulated'].includes(data.source) ||
            !Number.isFinite(Date.parse(data.timestamp))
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

        // Déclencher le scénario lorsque le capteur détecte OPEN
        if (device.type === 'SENSOR' && data.state === 'OPEN') {
            await executeDoorAutomation(device);
        }

    } catch (error) {
        console.error('Erreur traitement MQTT :', error.message);
    }
});
