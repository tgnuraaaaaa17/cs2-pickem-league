import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { firebaseSetupMessage, loginWithEmail } from '../services/authService'

function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || '/dashboard'

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      await loginWithEmail(email.trim(), password)
      navigate(from, { replace: true })
    } catch (cause) {
      const code = (cause as { code?: string }).code
      if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') setError('Email or password is incorrect. Check them and try again.')
      else if (code === 'auth/too-many-requests') setError('Too many attempts. Wait a moment, then try again.')
      else setError(cause instanceof Error ? cause.message : 'Could not log in. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return <section className="auth-page"><span className="eyebrow">WELCOME BACK</span><h1>Ready for<br />the next round?</h1><p>Log in to make picks and follow your score.</p>{firebaseSetupMessage() && <div className="auth-notice">{firebaseSetupMessage()}</div>}<form className="auth-form" onSubmit={handleSubmit} noValidate><label>Email<input type="email" placeholder="you@example.com" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label><label>Password<input type="password" placeholder="Your password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label>{error && <p className="form-message form-error" role="alert">{error}</p>}<button className="button button-dark" type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Continue'} <span>↗</span></button></form><p className="auth-switch">New to Pick’em Club? <Link to="/signup">Create an account</Link></p></section>
}

export default LoginPage
