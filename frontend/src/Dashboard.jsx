import { useEffect, useState } from 'react'

export default function Dashboard({ token, logout }) {
  const [devices, setDevices] = useState([])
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
    try { setDevices(await api('/api/my-devices')); setError('') }
    catch (e) { setError(e.message) }
  }

  async function command(id, level) {
    try {
      await api(`/api/devices/${id}/command`, { method: 'POST', body: JSON.stringify({ level }) })
      await load()
    } catch (e) { setError(e.message) }
  }

  useEffect(() => {
    load()
    const timer = setInterval(load, 5000)
    return () => clearInterval(timer)
  }, [])

  return (
    <main className="dashboard">
      <h1>Smart Home</h1>
      <button onClick={logout}>Se déconnecter</button>
      {error && <p className="error">{error}</p>}
      {devices.map((d) => (
        <section key={d._id} className="card">
          <h3>{d.name}</h3>
          <p>{d.room?.name} : {d.level > 0 ? `ON (${d.level}%)` : 'OFF'}</p>
          <button onClick={() => command(d._id, 100)}>ON</button>
          <button onClick={() => command(d._id, 30)}>30%</button>
          <button onClick={() => command(d._id, 0)}>OFF</button>
        </section>
      ))}
    </main>
  )
}
