import { useEffect, useState } from 'react'

const JOURS = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam']

export default function Horaires({ token }) {
  const [scenarios, setScenarios] = useState([])
  const [list, setList] = useState([])
  const [message, setMessage] = useState('')
  const headers = { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }
  const admin = localStorage.getItem('role') === 'ADMIN'

  async function api(url, options) {
    const res = await fetch(url, { headers, ...options })
    const r = await res.json()
    if (!res.ok) throw new Error(r.message || 'Erreur ' + res.status)
    return r.data
  }

  const load = () => api('/api/schedules').then(setList).catch((e) => setMessage(e.message))

  useEffect(() => {
    if (!admin) return
    load()
    api('/api/scenarios').then(setScenarios).catch((e) => setMessage(e.message))
  }, [token])

  async function add(e) {
    e.preventDefault()
    const form = new FormData(e.target)
    const days = form.getAll('days').map(Number)
    if (days.length === 0) return setMessage('Choisir au moins un jour')
    try {
      await api('/api/schedules', { method: 'POST', body: JSON.stringify({ scenario: form.get('scenario'), time: form.get('time'), days }) })
      setMessage('Horaire ajouté')
      load()
    } catch (err) { setMessage(err.message) }
  }

  async function toggle(s) {
    try {
      await api('/api/schedules/' + s._id, { method: 'PUT', body: JSON.stringify({ isActive: !s.isActive }) })
      load()
    } catch (err) { setMessage(err.message) }
  }

  if (!admin) return null

  return (
    <section className="d-card">
      <h3>⏰ Horaires</h3>
      <form onSubmit={add}>
        <select name="scenario" required>
          <option value="">Choisir un scénario</option>
          {scenarios.filter((s) => s.trigger === 'MANUAL').map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
        </select>
        <input type="time" name="time" required />
        <div>
          {JOURS.map((j, i) => <label key={j}><input type="checkbox" name="days" value={i} />{j} </label>)}
        </div>
        <button>Ajouter</button>
      </form>
      {list.map((s) => (
        <div key={s._id} className="d-line">
          <div><b>{s.scenario?.name || 'Scénario supprimé'}</b><small>{s.time} · {s.days.map((d) => JOURS[d]).join(', ')}</small></div>
          <button onClick={() => toggle(s)}>{s.isActive ? 'Désactiver' : 'Activer'}</button>
        </div>
      ))}
      {message && <p>{message}</p>}
    </section>
  )
}