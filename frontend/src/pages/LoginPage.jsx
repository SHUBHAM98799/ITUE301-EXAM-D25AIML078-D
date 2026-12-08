import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function LoginPage() {
  const { login, token, role } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  if (token) return <Navigate to={role === 'doctor' ? '/doctor' : '/book'} replace />

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setLoading(true)

    try {
      await login(email, password)
    } catch (error) {
      setError(error instanceof TypeError ? 'Unable to reach MediSlot. Please try again.' : error.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="panel login-panel" aria-labelledby="login-heading">
      <h1 id="login-heading">Sign in to MediSlot</h1>
      <p className="page-description">Use your clinic account to access appointments.</p>
      <form className="form-stack" onSubmit={handleSubmit}>
        <label>
          Email
          <input type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required />
        </label>
        <label>
          Password
          <input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
        </label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="button-primary" type="submit" disabled={loading}>{loading ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </section>
  )
}
