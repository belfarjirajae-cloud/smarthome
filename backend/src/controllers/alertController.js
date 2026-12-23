const Alert = require('../models/Alert');

exports.getAlerts = async (req, res) => {
    try {
        const alerts = await Alert.find()
            .populate('device')
            .sort({ timestamp: -1 });

        res.status(200).json({
            success: true,
            data: alerts
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Marquer une alerte comme lue
exports.markAlertAsRead = async (req, res) => {
    try {
        const alert = await Alert.findByIdAndUpdate(
            req.params.id,
            { isRead: true },
            { new: true }
        );

        if (!alert) {
            return res.status(404).json({
                success: false,
                message: 'Alerte introuvable'
            });
        }

        res.status(200).json({
            success: true,
            data: alert
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};