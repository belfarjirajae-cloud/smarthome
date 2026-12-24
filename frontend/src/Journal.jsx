import { useEffect, useState } from 'react'

export default function Journal({ token }) {
  const [list, setList] = useState([])

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch('/api/commands', { headers: { Authorization: 'Bearer ' + token } })
        if (res.ok) setList((await res.json()).data)
      } catch { /* serveur indisponible */ }
    }
    load()
    const timer = setInterval(load, 3000)
    return () => clearInterval(timer)
  }, [token])

  return (
    <section className="d-card">
      <h3>📋 Journal des commandes</h3>
      {list.length === 0 && <p>Aucune commande</p>}
      {list.map((c) => (
        <div key={c._id} className="d-line">
          <div>
            <b>{c.device?.name || 'Appareil supprimé'} : {c.action}</b>
            <small>{c.user?.name || 'Automatique'} · {new Date(c.timestamp).toLocaleString()} · {c.status}</small>
          </div>
        </div>
      ))}
    </section>
  )
}