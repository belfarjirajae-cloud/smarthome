import { useState } from 'react'

const ACTIONS = { ALL_ON: 'Toutes les lampes ON', FIRST_ON: 'Une seule lampe ON', ALL_OFF: 'Toutes les lampes OFF' }
const VIDE = { id: null, name: '', description: '', action: 'ALL_ON' }

export default function Scenarios({ token, scenarios, run, reload }) {
  const [form, setForm] = useState(VIDE)
  const [message, setMessage] = useState('')
  const admin = localStorage.getItem('role') === 'ADMIN'

  async function api(url, method, body) {
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: body ? JSON.stringify(body) : undefined
    })
    const text = await res.text()
    const r = text ? JSON.parse(text) : {}
    if (!res.ok || r.success === false) throw new Error(r.message || 'Erreur ' + res.status)
    return r
  }

  async function action(url, method, body, ok) {
    try {
      await api(url, method, body)
      setMessage(ok)
      reload()
      return true
    } catch (e) {
      setMessage(e.message)
      return false
    }
  }

  async function save(e) {
    e.preventDefault()
    const { id, ...data } = form
    const done = id
      ? await action('/api/scenarios/' + id, 'PUT', data, 'Scénario modifié')
      : await action('/api/scenarios', 'POST', { ...data, trigger: 'MANUAL' }, 'Scénario ajouté')
    if (done) setForm(VIDE)
  }

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  return (
    <section className="d-card" id="scenarios">
      <h3>▶️ Scénarios</h3>
      {scenarios.map((s) => (
        <div key={s._id} className="d-line">
          <div><b>{s.name}</b><small> {ACTIONS[s.action]}{s.isActive ? '' : ' (désactivé)'}</small></div>
          <button onClick={() => run(s)} disabled={!s.isActive}>Lancer</button>
          {admin && <>
            <button onClick={() => setForm({ id: s._id, name: s.name, description: s.description || '', action: s.action })}>Modifier</button>
            <button onClick={() => action('/api/scenarios/' + s._id, 'PUT', { isActive: !s.isActive }, 'État modifié')}>{s.isActive ? 'Désactiver' : 'Activer'}</button>
            <button onClick={() => window.confirm('Supprimer ' + s.name + ' ?') && action('/api/scenarios/' + s._id, 'DELETE', null, 'Scénario supprimé')}>Supprimer</button>
          </>}
        </div>
      ))}
      {admin && (
        <form onSubmit={save}>
          <h4>{form.id ? 'Modifier le scénario' : 'Nouveau scénario'}</h4>
          <input name="name" placeholder="Nom" value={form.name} onChange={change} required />
          <input name="description" placeholder="Description" value={form.description} onChange={change} />
          <select name="action" value={form.action} onChange={change}>
            {Object.entries(ACTIONS).map(([v, label]) => <option key={v} value={v}>{label}</option>)}
          </select>
          <button>{form.id ? 'Enregistrer' : 'Ajouter'}</button>
          {form.id && <button type="button" onClick={() => setForm(VIDE)}>Annuler</button>}
        </form>
      )}
      {message && <p>{message}</p>}
    </section>
  )
}