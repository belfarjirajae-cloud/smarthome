import { useEffect, useState } from 'react'
import './dashboard.css'
import Horaires from './Horaires'
import Niveau from './Niveau' 
import Journal from './Journal'

export default function Dashboard({ token, logout }) {
  const [devices, setDevices] = useState([])
  const [alerts, setAlerts] = useState([])
  const [scenarios, setScenarios] = useState([])
  const [error, setError] = useState('')

  async function api(url, options = {}) {
    const res = await fetch(url, {
      ...options,
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }
    })
    if (res.status === 401) { logout(); throw new Error('Session expired') }
    if (!res.ok) throw new Error('Error ' + res.status + ' ' + url)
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

  async function toggle(d) {
    try {
      const action = d.state === 'ON' ? 'OFF' : 'ON'
      await api('/api/commands', { method: 'POST', body: JSON.stringify({ deviceId: d.deviceId, action }) })
      setTimeout(load, 1000)
    } catch (e) { setError(e.message) }
  }
    async function run(s) {
    try {
      await api('/api/scenarios/' + s._id + '/run', { method: 'POST' })
      setTimeout(load, 1500)
    } catch (e) { setError(e.message) }
  }
  useEffect(() => {
    load()
    const timer = setInterval(load, 3000)
    return () => clearInterval(timer)
  }, [])

  const leds = devices.filter((d) => d.type === 'LED')
  const sensors = devices.filter((d) => d.type === 'SENSOR')
  const rooms = [...new Set(devices.map((d) => d.room?.name).filter(Boolean))]
  const online = devices.some((d) => d.lastSeen && Date.now() - new Date(d.lastSeen) < 20000)
  const stats = [
    ['rooms', '🏠', 'Rooms', rooms.length, 'violet'],
    ['devices', '📟', 'Devices', devices.length, 'blue'],
    ['alerts', '🔔', 'Alerts', alerts.length, 'pink'],
    ['home', online ? '✅' : '⚠️', 'System Status', online ? 'Online' : 'Offline', 'green']
  ]
  const menu = [['home', '🏠 Dashboard'], ['rooms', '🚪 Rooms'], ['devices', '📟 Devices'],
    ['scenarios', '▶️ Scenarios'], ['alerts', '🔔 Alerts']]

  return (
    <div className="d-app">
      <aside className="d-side">
        <div className="d-logo">🏡<b>Smart Home</b><small>Smarter. Safer. Together.</small></div>
        {menu.map(([id, label]) => <a key={id} href={'#' + id}>{label}</a>)}
        <button onClick={logout}>↪ Logout</button>
      </aside>

      <div className="d-content" id="home">
        <header>
          <div><h1>Welcome back 👋</h1><p>Control and monitor your smart home easily.</p></div>
          <span className={online ? 'd-badge on' : 'd-badge'}>● {online ? 'Online' : 'Offline'}</span>
          <span>📅 {new Date().toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })}</span>
        </header>
        {error && <p className="error">{error}</p>}

        <div className="d-stats">
          {stats.map(([id, icon, label, value, color]) => (
            <a key={label} href={'#' + id} className={'d-stat ' + color}>
              <span>{icon}</span><div>{label}<strong>{value}</strong></div>
            </a>
          ))}
        </div>

        <div className="d-row">
          <section className="d-card" id="rooms">
            <h3>🏠 My Home</h3>
            <div className="d-house">🏡</div>
            <p>{rooms.join(', ') || 'No room assigned'}</p>
          </section>

          <section className="d-card">
            <h3>🚪 Door Sensor</h3>
            {sensors.length === 0 && <p>No sensor connected</p>}
            {sensors.map((s) => (
              <div key={s._id} className="d-door">🚪<strong>{s.state}</strong>{s.name}</div>
            ))}
          </section>

          <section className="d-card" id="devices">
            <h3>💡 LED Lights</h3>
            {leds.length === 0 && <p>No device</p>}
            {leds.map((d) => (
              <div key={d._id} className="d-line">
                <span className={d.state === 'ON' ? 'd-bulb on' : 'd-bulb'}>💡</span>
                <div><b>{d.name}</b><small>LED is {d.state}</small></div>
                <button onClick={() => toggle(d)}>⏻ Turn {d.state === 'ON' ? 'OFF' : 'ON'}</button>
              </div>
            ))}
          </section>
        </div>
         <Niveau token={token} />
         <Journal token={token} />
          <Horaires token={token} />
        <div className="d-row two">
          <section className="d-card" id="alerts">
            <h3>🔔 Recent Alerts</h3>
            {alerts.length === 0 && <p>No alerts</p>}
            {alerts.slice(0, 4).map((a) => (
              <div key={a._id} className="d-line">⚠️<div><b>{a.message}</b></div></div>
            ))}
          </section>
          <section className="d-card" id="scenarios">
            <h3>▶️ Scenarios</h3>
            {scenarios.length === 0 && <p>No scenarios</p>}
            {scenarios.map((s) => (
             <div key={s._id} className="d-line">🌙<div><b>{s.name}</b><small>   {s.description}</small></div><button onClick={() => run(s)}>Lancer</button></div>
            ))}
          </section>
        </div>
      </div>
    </div>
  )
}
