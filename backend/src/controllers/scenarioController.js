const Scenario = require('../models/Scenario');

// Ajouter un scénario (ADMIN seulement)
exports.createScenario = async (req, res) => {
    try {
        const { name, description, trigger, action, duration } = req.body;

        if (!name || !trigger || !action) {
            return res.status(400).json({
                success: false,
                message: 'Les champs obligatoires sont manquants'
            });
        }

        const scenario = await Scenario.create({
            name,
            description,
            trigger,
            action,
            duration
        });

        res.status(201).json({
            success: true,
            data: scenario
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Consulter les scénarios
exports.getScenarios = async (req, res) => {
    try {
        const scenarios = await Scenario.find();

        res.status(200).json({
            success: true,
            data: scenarios
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Modifier un scénario
exports.updateScenario = async (req, res) => {
    try {
        const scenario = await Scenario.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );

        if (!scenario) {
            return res.status(404).json({
                success: false,
                message: 'Scénario introuvable'
            });
        }

        res.status(200).json({
            success: true,
            data: scenario
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Supprimer un scénario
exports.deleteScenario = async (req, res) => {
    try {
        const scenario = await Scenario.findByIdAndDelete(req.params.id);

        if (!scenario) {
            return res.status(404).json({
                success: false,
                message: 'Scénario introuvable'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Scénario supprimé'
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};