import { useState } from 'react'
import Dashboard from './Dashboard'

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('token'))
  const [isRegister, setIsRegister] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  async function submit(e) {
    e.preventDefault()
    setError('')
    setMessage('')
    const body = Object.fromEntries(new FormData(e.target))
    try {
      const res = await fetch(isRegister ? '/api/auth/register' : '/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      })
      if (!res.ok) {
        return setError(isRegister
          ? 'Inscription impossible, vérifiez les champs'
          : 'Email ou mot de passe incorrect')
      }
      if (isRegister) {
        setIsRegister(false)
        return setMessage('Compte créé, connectez-vous')
      }
      const data = await res.json()
      localStorage.setItem('token', data.token)
      localStorage.setItem('role', data.user.role)
      setToken(data.token)
    } catch {
      setError('Serveur indisponible')
    }
  }

  function toggle() {
    setIsRegister(!isRegister)
    setError('')
    setMessage('')
  }

  function logout() {
    localStorage.clear()
    setToken(null)
  }

  if (token) return <Dashboard token={token} logout={logout} />

  return (
    <main>
      <h1>Smart Home</h1>
      <form key={isRegister ? 'register' : 'login'} onSubmit={submit}>
        {isRegister && <input name="name" placeholder="Nom" required />}
        <input name="email" type="email" placeholder="Email" required />
        <input name="password" type="password" placeholder="Mot de passe" required />
        <button>{isRegister ? "S'inscrire" : 'Se connecter'}</button>
      </form>
      <button type="button" onClick={toggle}>
        {isRegister ? "J'ai déjà un compte" : 'Créer un compte'}
      </button>
      {message && <p>{message}</p>}
      {error && <p className="error">{error}</p>}
    </main>
  )
}
