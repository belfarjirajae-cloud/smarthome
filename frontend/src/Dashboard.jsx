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

  const rooms = new Set(devices.map((d) => d.room?._id)).size
  const online = devices.some((d) => d.lastSeen && Date.now() - new Date(d.lastSeen) < 20000)
  const stats = [
    ['🏠', 'Pièces', rooms],
    ['💡', 'Appareils', devices.length],
    ['🔔', 'Alertes', alerts.length],
    ['📶', 'ESP32', online ? 'En ligne' : 'Hors ligne']
  ]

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
        <div className="grid">
          {devices.map((d) => (
            <div key={d._id} className="card center">
              <div className={d.state === 'ON' ? 'bulb on' : 'bulb'}>💡</div>
              <h3>{d.name}</h3>
              <small>
                {d.room?.name} · {d.state} · {d.source === 'simulated' ? 'simulé' : 'réel'}
              </small>
              {isAdmin && (
                <div>
                  <button onClick={() => command(d.deviceId, 'ON')}>ON</button>
                  <button onClick={() => command(d.deviceId, 'OFF')}>OFF</button>
                </div>
              )}
            </div>
          ))}
        </div>

        <h2 id="scenarios">Scénarios</h2>
        {scenarios.map((s) => (
          <div key={s._id} className="card">{s.name}</div>
        ))}

        <h2 id="alerts">Alertes récentes</h2>
        {alerts.slice(0, 5).map((a) => (
          <div key={a._id} className="card">⚠️ {a.message}</div>
        ))}
      </div>
    </div>
  )
}