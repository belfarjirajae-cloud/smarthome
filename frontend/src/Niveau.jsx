import { useEffect, useState } from 'react'

export default function Niveau({ token }) {
  const [leds, setLeds] = useState([])
  const headers = { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }

  async function load() {
    try {
      const res = await fetch('/api/devices', { headers })
      if (res.ok) setLeds((await res.json()).data.filter((d) => d.type === 'LED'))
    } catch { /* serveur indisponible */ }
  }

  useEffect(() => {
    load()
    const timer = setInterval(load, 3000)
    return () => clearInterval(timer)
  }, [token])

  async function send(deviceId, level) {
    await fetch('/api/commands', { method: 'POST', headers, body: JSON.stringify({ deviceId, level }) })
    setTimeout(load, 1500)
  }

  return (
    <section className="d-card">
      <h3>🔆 Niveau des lampes</h3>
      {leds.map((d) => (
        <div key={d._id} className="d-line">
          <div><b>{d.name}</b><small>{d.level} %</small></div>
          <input type="range" min="0" max="100" step="10" key={d.level} defaultValue={d.level}
            onPointerUp={(e) => send(d.deviceId, Number(e.target.value))} />
        </div>
      ))}
    </section>
  )
}