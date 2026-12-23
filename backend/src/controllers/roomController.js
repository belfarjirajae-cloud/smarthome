
const Room = require('../models/Room');

// Créer une chambre
exports.createRoom = async (req, res) => {
    try {
        const { name, description } = req.body;

        if (!name) {
            return res.status(400).json({
                success: false,
                message: 'Le nom de la chambre est obligatoire'
            });
        }

        const room = await Room.create({
            name,
            description
        });

        res.status(201).json({
            success: true,
            message: 'Chambre créée avec succès',
            data: room
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Récupérer les chambres
exports.getRooms = async (req, res) => {
    try {
        let rooms;

        if (req.user.role === 'ADMIN') {
            rooms = await Room.find();
        } else {
            rooms = await Room.find({
                assignedUsers: req.user.id
            });
        }

        res.status(200).json({
            success: true,
            data: rooms
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Modifier une chambre
exports.updateRoom = async (req, res) => {
    try {
        const updatedRoom = await Room.findByIdAndUpdate(
            req.params.id,
            req.body,
            {
                new: true,
                runValidators: true
            }
        );

        if (!updatedRoom) {
            return res.status(404).json({
                success: false,
                message: 'Chambre introuvable'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Chambre modifiée avec succès',
            data: updatedRoom
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Supprimer une chambre
exports.deleteRoom = async (req, res) => {
    try {
        const deletedRoom = await Room.findByIdAndDelete(req.params.id);

        if (!deletedRoom) {
            return res.status(404).json({
                success: false,
                message: 'Chambre introuvable'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Chambre supprimée avec succès',
            data: deletedRoom
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};
