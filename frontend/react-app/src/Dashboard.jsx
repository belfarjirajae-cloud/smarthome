
import { useEffect, useState } from 'react'

export default function Dashboard({ token, logout }) {
  const [devices, setDevices] = useState([])
  const [error, setError] = useState('')
  const role = localStorage.getItem('role')

  async function api(url, options = {}) {
    const res = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + token
      }
    })

    if (res.status === 401) {
      logout()
      throw new Error('Session expirée')
    }

    const data = await res.json()

    if (!res.ok) {
      throw new Error(data.message || 'Erreur ' + res.status)
    }

    return data
  }

  async function load() {
    try {
      const result = await api('/api/devices')
      setDevices(result.data || [])
      setError('')
    } catch (e) {
      setError(e.message)
    }
  }

  async function command(deviceId, action) {
    try {
      await api('/api/commands', {
        method: 'POST',
        body: JSON.stringify({ deviceId, action })
      })
      await load()
    } catch (e) {
      setError(e.message)
    }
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

      <p>Role : {role}</p>

      {error && <p className="error">{error}</p>}

      {devices.length === 0 && !error && (
        <p>Aucun appareil trouvé.</p>
      )}

      {devices.map((d) => (
        <section key={d._id} className="card">
          <h3>{d.name}</h3>
          <p>Identifiant : {d.deviceId}</p>
          <p>Type : {d.type}</p>
          <p>Pièce : {d.room?.name || 'Non définie'}</p>
          <p>État : {d.state}</p>
          <p>Connexion : {d.connectionStatus || 'Inconnue'}</p>

          {d.type === 'LED' && role === 'ADMIN' && (
            <>
              <button onClick={() => command(d.deviceId, 'ON')}>
                ON
              </button>

              <button onClick={() => command(d.deviceId, 'OFF')}>
                OFF
              </button>
            </>
          )}
        </section>
      ))}
    </main>
  )
}
