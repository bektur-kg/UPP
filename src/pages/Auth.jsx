import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

const modes = ['signin', 'signup']

function useAuthMode() {
  const [params] = useSearchParams()
  const mode = params.get('mode')?.toLowerCase()
  return modes.includes(mode) ? mode : 'signin'
}

function buildRedirectUrl(params, redirect) {
  const next = new URLSearchParams(params)
  if (redirect) next.set('redirect', redirect)
  return `?${next.toString()}`
}

export default function AuthPage() {
  const { user, login, register } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [params] = useSearchParams()
  const mode = useAuthMode()
  const redirect = params.get('redirect') || '/'
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)

  const inverseMode = mode === 'signin' ? 'signup' : 'signin'
  const inverseLabel = mode === 'signin' ? 'Create an account' : 'Sign in instead'

  useEffect(() => {
    if (user) {
      navigate(redirect, { replace: true })
    }
  }, [user, redirect, navigate])

  const title = mode === 'signin' ? 'Welcome back' : 'Join the community'
  const subtitle =
    mode === 'signin'
      ? 'Enter your credentials to continue reviewing and publishing projects.'
      : 'Create an account using your university email to submit your builds.'

  useEffect(() => {
    setError('')
    setStatus('')
  }, [mode])

  const isValid = useMemo(() => {
    if (!email.trim() || !password.trim()) return false
    if (mode === 'signup' && !fullName.trim()) return false
    return true
  }, [email, password, fullName, mode])

  async function handleSubmit(event) {
    event.preventDefault()
    if (!isValid || busy) return

    try {
      setBusy(true)
      setError('')
      setStatus('')
      if (mode === 'signin') {
        await login({ email, password })
        setStatus('Signed in. Redirecting…')
      } else {
        await register({ fullName, email, password })
        setStatus('Account created. Redirecting…')
      }
      setTimeout(() => navigate(redirect, { replace: true }), 600)
    } catch (err) {
      const code = err?.message || 'unknown'
      const messages = {
        account_exists: 'An account already exists for that email.',
        invalid_credentials: 'That email/password combination was not found.',
        email_required: 'Email is required.',
        password_required: 'Password is required.',
        name_required: 'Please enter your full name.',
      }
      setError(messages[code] || 'Something went wrong. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  function switchMode() {
    navigate({ pathname: '/auth', search: buildRedirectUrl({ mode: inverseMode }, redirect) })
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-tabs">
          {modes.map((item) => (
            <button
              key={item}
              type="button"
              className={`auth-tab${mode === item ? ' active' : ''}`}
              onClick={() =>
                navigate({ pathname: '/auth', search: buildRedirectUrl({ mode: item }, redirect) }, { replace: true })
              }
            >
              {item === 'signin' ? 'Sign in' : 'Sign up'}
            </button>
          ))}
        </div>
        <header className="page-header">
          <h1 className="page-title">{title}</h1>
          <p className="page-subtitle">{subtitle}</p>
        </header>
        {error && <div className="error" role="alert">{error}</div>}
        {status && <div className="success" role="status">{status}</div>}
        <form className="auth-form" onSubmit={handleSubmit}>
          {mode === 'signup' && (
            <div className="field">
              <span className="field-label">Full name</span>
              <input
                autoComplete="name"
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                placeholder="Aigerim Mukhamedkhan"
              />
            </div>
          )}
          <div className="field">
            <span className="field-label">University email</span>
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="student@upp.edu"
            />
          </div>
          <div className="field">
            <span className="field-label">Password</span>
            <input
              type="password"
              autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="••••••••"
            />
          </div>
          <button type="submit" className="btn primary" disabled={!isValid || busy}>
            {busy ? 'Please wait…' : mode === 'signin' ? 'Sign in' : 'Create account'}
          </button>
        </form>
        <div className="auth-footnote">
          <span>{mode === 'signin' ? 'New to UPP?' : 'Already have an account?'}</span>{' '}
          <button type="button" className="back-link" onClick={switchMode}>
            {inverseLabel}
          </button>
        </div>
        <div className="auth-footnote">
          <Link to="/">← Return to home</Link>
        </div>
      </div>
    </div>
  )
}
