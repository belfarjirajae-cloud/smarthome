import { useState } from 'react'
import Dashboard from './Dashboard'

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('token'))
  const [error, setError] = useState('')

  async function login(e) {
    e.preventDefault()
    setError('')
    const { email, password } = Object.fromEntries(new FormData(e.target))
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      })
      const data = await res.json()
      if (!res.ok) return setError('Email ou mot de passe incorrect')
      localStorage.setItem('token', data.token)
      localStorage.setItem('role', data.user.role)
      setToken(data.token)
    } catch {
      setError('Serveur indisponible')
    }
  }

  function logout() {
    localStorage.clear()
    setToken(null)
  }

  if (token) return <Dashboard token={token} logout={logout} />

  return (
    <main>
      <h1>Smart Home</h1>
      <form onSubmit={login}>
        <input name="email" type="email" placeholder="Email" required />
        <input name="password" type="password" placeholder="Mot de passe" required />
        <button>Se connecter</button>
      </form>
      {error && <p className="error">{error}</p>}
    </main>
  )
}