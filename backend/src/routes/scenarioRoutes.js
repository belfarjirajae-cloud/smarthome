const express = require('express');
const router = express.Router();

const scenarioController = require('../controllers/scenarioController');
const verifyToken = require('../middleware/authMiddleware');
const verifyRole = require('../middleware/roleMiddleware');

router.use(verifyToken);

// Consulter les scénarios
router.get('/', scenarioController.getScenarios);

// Ajouter un scénario
router.post('/', verifyRole('ADMIN'), scenarioController.createScenario);

// Modifier un scénario
router.put('/:id', verifyRole('ADMIN'), scenarioController.updateScenario);

// Supprimer un scénario
router.delete('/:id', verifyRole('ADMIN'), scenarioController.deleteScenario);
router.post('/:id/run', scenarioController.runScenario);
module.exports = router;