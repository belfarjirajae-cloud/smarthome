const Device = require('../models/Device');
const Room = require('../models/Room');

// Ajouter un appareil (ADMIN seulement)
exports.createDevice = async (req, res) => {
    try {
        const { name, deviceId, type, room } = req.body;

        if (!name || !deviceId || !type || !room) {
            return res.status(400).json({
                success: false,
                message: 'Tous les champs sont obligatoires'
            });
        }

        const existingDevice = await Device.findOne({ deviceId });

        if (existingDevice) {
            return res.status(409).json({
                success: false,
                message: 'Cet appareil existe déjà'
            });
        }

        const existingRoom = await Room.findById(room);

        if (!existingRoom) {
            return res.status(404).json({
                success: false,
                message: 'Pièce introuvable'
            });
        }

        const device = await Device.create({
            name,
            deviceId,
            type,
            room
        });

        res.status(201).json({
            success: true,
            data: device
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Consulter les appareils
exports.getDevices = async (req, res) => {
    try {
        let devices;

        if (req.user.role === 'ADMIN') {
            devices = await Device.find().populate('room');
        } else {
            const rooms = await Room.find({
                assignedUsers: req.user.id
            });

            const roomIds = rooms.map(room => room._id);

            devices = await Device.find({
                room: { $in: roomIds }
            }).populate('room');
        }

        res.status(200).json({
            success: true,
            data: devices
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Modifier un appareil (ADMIN seulement)
exports.updateDevice = async (req, res) => {
    try {
        const { name, type, room } = req.body;

        const updates = {};
        if (name !== undefined) updates.name = name;
        if (type !== undefined) updates.type = type;
        if (room !== undefined) updates.room = room;

        const device = await Device.findByIdAndUpdate(
            req.params.id,
            updates,
            { new: true, runValidators: true }
        );

        if (!device) {
            return res.status(404).json({
                success: false,
                message: 'Appareil introuvable'
            });
        }

        res.status(200).json({
            success: true,
            data: device
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Supprimer un appareil (ADMIN seulement)
exports.deleteDevice = async (req, res) => {
    try {
        const device = await Device.findByIdAndDelete(req.params.id);

        if (!device) {
            return res.status(404).json({
                success: false,
                message: 'Appareil introuvable'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Appareil supprimé'
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};