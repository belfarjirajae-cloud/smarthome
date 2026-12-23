import { useEffect, useState } from 'react'
import Chart from './Chart'

export default function Dashboard({ token, logout }) {
  const isAdmin = localStorage.getItem('role') === 'ADMIN'
  const [devices, setDevices] = useState([])
  const [alerts, setAlerts] = useState([])
  const [scenarios, setScenarios] = useState([])
  const [last, setLast] = useState(null)
  const [error, setError] = useState('')

  async function api(url, options = {}) {
    const res = await fetch(url, {
      ...options,
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }
    })
    if (res.status === 401) { logout(); throw new Error('Session expirée') }
    if (!res.ok) throw new Error('Erreur ' + res.status)
    return res.json()
  }

  async function load() {
    try {
      setDevices(await api('/api/my-devices'))
      setAlerts(await api('/api/alerts'))
      if (isAdmin) {
        setScenarios(await api('/api/scenarios'))
        setLast((await api('/api/measures'))[0])
      }
      setError('')
    } catch (e) { setError(e.message) }
  }

  async function post(url, body) {
    try {
      await api(url, { method: 'POST', body: JSON.stringify(body) })
      await load()
    } catch (e) { setError(e.message) }
  }

  useEffect(() => {
    load()
    const timer = setInterval(load, 5000)
    return () => clearInterval(timer)
  }, [])

  const rooms = new Set(devices.map((d) => d.room?._id)).size
  const online = last && Date.now() - new Date(last.timestamp) < 20000
  const stats = [
    ['🏠', 'Pièces', rooms],
    ['💡', 'Appareils', devices.length],
    ['🔔', 'Alertes', alerts.length],
    ['📶', 'ESP32', !last ? '—' : online ? 'En ligne' : 'Hors ligne']
  ]

  return (
    <div className="layout">
      <aside>
        <h2>🏡 Smart Home</h2>
        <a href="#home">Dashboard</a>
        <a href="#devices">Appareils</a>
        {isAdmin && <a href="#scenarios">Scénarios</a>}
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

        {last && (
          <div className="card">
            🌡️ Température<strong>{last.temperature} °C</strong>
            <small>
              {last.source === 'simulated' ? 'Donnée simulée' : 'Donnée réelle'}
              {' · '}{new Date(last.timestamp).toLocaleTimeString()}
            </small>
          </div>
        )}

        {isAdmin && <Chart token={token} />}

        <h2 id="devices">Appareils</h2>
        <div className="grid">
          {devices.map((d) => (
            <div key={d._id} className="card center">
              <div className={d.level > 0 ? 'bulb on' : 'bulb'}>💡</div>
              <h3>{d.name}</h3>
              <small>{d.room?.name} · {d.level > 0 ? `ON ${d.level}%` : 'OFF'}</small>
              <div>
                {[[100, 'ON'], [30, '30%'], [0, 'OFF']].map(([level, text]) => (
                  <button key={level} onClick={() => post(`/api/devices/${d._id}/command`, { level })}>
                    {text}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        {isAdmin && (
          <>
            <h2 id="scenarios">Scénarios</h2>
            {scenarios.map((s) => (
              <div key={s._id} className="card row">
                <span>🌙 {s.name} {s.time && `(${s.time})`}</span>
                <button onClick={() => post(`/api/scenarios/${s._id}/run`, {})}>Lancer</button>
              </div>
            ))}
          </>
        )}

        <h2 id="alerts">Alertes récentes</h2>
        {alerts.slice(0, 5).map((a) => (
          <div key={a._id} className="card row">
            <span>⚠️ {a.message}</span>
            <small>{new Date(a.timestamp).toLocaleTimeString()}</small>
          </div>
        ))}
      </div>
    </div>
  )
}