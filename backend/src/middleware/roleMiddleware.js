
const verifyRole = (requiredRole) => {
    return (req, res, next) => {

        // Vérifier si l'utilisateur est authentifié
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: 'Utilisateur non authentifié'
            });
        }

        // Vérifier le rôle
        if (req.user.role !== requiredRole) {
            return res.status(403).json({
                success: false,
                message: 'Accès interdit : permissions insuffisantes'
            });
        }

        next();
    };
};

module.exports = verifyRole;
