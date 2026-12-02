import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { firebaseSetupMessage, registerWithEmail } from '../services/authService'

function SignupPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || '/dashboard'

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    if (name.trim().length < 2) return setError('Enter a display name with at least 2 characters.')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError('Enter a valid email address.')
    if (password.length < 8 || !/\d/.test(password) || !/[^A-Za-z0-9]/.test(password)) return setError('Use at least 8 characters, including one number and one special character.')
    if (password !== confirmation) return setError('The passwords do not match.')

    setBusy(true)
    try {
      await registerWithEmail(name.trim(), email.trim(), password)
      navigate(from, { replace: true })
    } catch (cause) {
      const code = (cause as { code?: string }).code
      if (code === 'auth/email-already-in-use') setError('An account with this email already exists. Log in instead.')
      else if (code === 'auth/weak-password') setError('Choose a stronger password.')
      else if (code === 'auth/invalid-email') setError('Enter a valid email address.')
      else setError(cause instanceof Error ? cause.message : 'Could not create your account. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return <section className="auth-page"><span className="eyebrow">JOIN THE COMMUNITY</span><h1>Make your<br />first pick.</h1><p>Create an account and get on the board.</p>{firebaseSetupMessage() && <div className="auth-notice">{firebaseSetupMessage()}</div>}<form className="auth-form" onSubmit={handleSubmit} noValidate><label>Display name<input placeholder="Your gamer tag" autoComplete="nickname" value={name} onChange={(event) => setName(event.target.value)} required minLength={2} /></label><label>Email<input type="email" placeholder="you@example.com" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label><label>Password<input type="password" placeholder="8+ characters, number & symbol" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label><label>Confirm password<input type="password" placeholder="Enter it again" autoComplete="new-password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} required /></label>{error && <p className="form-message form-error" role="alert">{error}</p>}<button className="button button-orange" type="submit" disabled={busy}>{busy ? 'Creating account…' : 'Create account'} <span>↗</span></button></form><p className="auth-switch">Already registered? <Link to="/login">Log in</Link></p></section>
}

export default SignupPage
