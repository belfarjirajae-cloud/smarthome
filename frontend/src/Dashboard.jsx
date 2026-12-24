import { useEffect, useState } from 'react'

export default function Dashboard({ token, logout }) {
  const isAdmin = localStorage.getItem('role') === 'ADMIN'
  const [devices, setDevices] = useState([])
  const [alerts, setAlerts] = useState([])
  const [scenarios, setScenarios] = useState([])
  const [error, setError] = useState('')

  async function api(url, options = {}) {
    const res = await fetch(url, {
      ...options,
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }
    })
    if (res.status === 401) { logout(); throw new Error('Session expirée') }
    if (!res.ok) throw new Error('Erreur ' + res.status + ' ' + url)
    return (await res.json()).data
  }

  async function load() {
    try {
      setDevices(await api('/api/devices'))
      setAlerts(await api('/api/alerts'))
      setScenarios(await api('/api/scenarios'))
      setError('')
    } catch (e) { setError(e.message) }
  }

  async function command(deviceId, action) {
    try {
      await api('/api/commands', { method: 'POST', body: JSON.stringify({ deviceId, action }) })
      setTimeout(load, 1000)
    } catch (e) { setError(e.message) }
  }

  useEffect(() => {
    load()
    const timer = setInterval(load, 3000)
    return () => clearInterval(timer)
  }, [])

  const rooms = {}
  for (const d of devices) {
    const name = d.room?.name || 'Sans pièce'
    if (!rooms[name]) rooms[name] = []
    rooms[name].push(d)
  }
  const roomCount = new Set(devices.map((d) => d.room?.name).filter(Boolean)).size
  const online = devices.some((d) => d.lastSeen && Date.now() - new Date(d.lastSeen) < 20000)
  const stats = [
    ['🏠', 'Pièces', roomCount],
    ['💡', 'Appareils', devices.length],
    ['🔔', 'Alertes', alerts.length],
    ['📶', 'ESP32', online ? 'En ligne' : 'Hors ligne']
  ]

  function device(d) {
    const isLed = d.type === 'LED'
    const active = d.state === 'ON' || d.state === 'OPEN'
    const source = d.source === 'simulated' ? 'simulé' : d.source ? 'réel' : 'source inconnue'
    return (
      <div key={d._id} className="card center">
        <div className={active ? 'bulb on' : 'bulb'}>{isLed ? '💡' : '🚪'}</div>
        <h3>{d.name}</h3>
        <small>{d.state || 'état inconnu'}, {source}</small>
        {isAdmin && isLed && (
          <div>
            <button onClick={() => command(d.deviceId, 'ON')}>ON</button>
            <button onClick={() => command(d.deviceId, 'OFF')}>OFF</button>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="layout">
      <aside>
        <h2>🏡 Smart Home</h2>
        <a href="#home">Dashboard</a>
        <a href="#devices">Appareils</a>
        <a href="#scenarios">Scénarios</a>
        <a href="#alerts">Alertes</a>
        <button onClick={logout}>Se déconnecter</button>
      </aside>

      <div className="content" id="home">
        <h1>Bienvenue 👋</h1>
        {error && <p className="error">{error}</p>}
        <div className="grid">
          {stats.map(([icon, label, value]) => (
            <div key={label} className="card">{icon} {label}<strong>{value}</strong></div>
          ))}
        </div>

        <h2 id="devices">Appareils</h2>
        {Object.entries(rooms).map(([name, list]) => (
          <section key={name}>
            <h3>{name}</h3>
            <div className="grid">{list.map(device)}</div>
          </section>
        ))}

        <h2 id="scenarios">Scénarios</h2>
        {scenarios.length === 0 && <p>Aucun scénario</p>}
        {scenarios.map((s) => (
          <div key={s._id} className="card">{s.name}</div>
        ))}

        <h2 id="alerts">Alertes récentes</h2>
        {alerts.length === 0 && <p>Aucune alerte</p>}
        {alerts.slice(0, 5).map((a) => (
          <div key={a._id} className="card">⚠️ {a.message}</div>
        ))}
      </div>
    </div>
  )
}
