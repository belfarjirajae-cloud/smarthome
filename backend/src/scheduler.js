const Schedule = require('./models/Schedule');
const { runScenario } = require('./controllers/scenarioController');

let lastRun = '';

setInterval(async () => {
    const now = new Date();
    const time = now.toTimeString().slice(0, 5);
    const stamp = now.toDateString() + time;
    if (stamp === lastRun) return;
    lastRun = stamp;
    try {
        const list = await Schedule.find({ time, days: now.getDay(), isActive: true })
            .populate('scenario');
        for (const s of list) {
            if (!s.scenario || !s.scenario.isActive) continue;
            const res = {
                status() { return this; },
                json(r) { console.log('Horaire', time, s.scenario.name, r.success ? 'OK' : r.message); }
            };
            await runScenario({ params: { id: s.scenario._id }, user: { role: 'ADMIN' } }, res);
        }
    } catch (error) {
        console.error('Erreur horaire :', error.message);
    }
}, 10000);