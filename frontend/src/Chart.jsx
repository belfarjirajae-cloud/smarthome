import { useEffect, useState } from 'react'
import { LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer } from 'recharts'

export default function Chart({ token }) {
  const [data, setData] = useState([])

  async function load() {
    try {
      const res = await fetch('/api/measures', { headers: { Authorization: 'Bearer ' + token } })
      if (!res.ok) return
      const list = await res.json()
      setData(list.reverse().map((m) => ({
        time: new Date(m.timestamp).toLocaleTimeString(),
        temperature: m.temperature
      })))
    } catch { /* serveur indisponible */ }
  }

  useEffect(() => {
    load()
    const timer = setInterval(load, 5000)
    return () => clearInterval(timer)
  }, [])

  return (
    <div className="card">
      📈 Historique de la température (20 dernières mesures)
      <ResponsiveContainer width="100%" height={250}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="time" />
          <YAxis unit="°C" />
          <Tooltip />
          <Line dataKey="temperature" stroke="#6d28d9" isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}