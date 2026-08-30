import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { supabase, isSupabaseConfigured } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'

export function Login() {
  const { user } = useAuth(); const navigate = useNavigate(); const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [error, setError] = useState(''); const [busy, setBusy] = useState(false)
  if (user) return <Navigate to="/dashboard" replace />
  async function submit(event: React.FormEvent) { event.preventDefault(); setBusy(true); setError(''); if (!isSupabaseConfigured) { setError('Add your Supabase environment variables to sign in.'); setBusy(false); return } const { error: signInError } = await supabase.auth.signInWithPassword({ email, password }); if (signInError) setError(signInError.message); else navigate('/dashboard'); setBusy(false) }
  return <main className="app-shell"><header className="topbar"><Link className="brand" to="/login">link<span className="brand-mark">cord</span></Link></header><div className="page-wrap narrow"><section className="auth-panel panel"><div className="eyebrow">Requester access</div><h1 className="auth-title">Welcome back.</h1><p className="subhead">Sign in to create a private, one-time location request.</p><form className="form" onSubmit={submit}><label className="field">Email<input type="email" required value={email} onChange={e => setEmail(e.target.value)} /></label><label className="field">Password<input type="password" required value={password} onChange={e => setPassword(e.target.value)} /></label>{error && <p className="error-message">{error}</p>}<button className="primary-button wide" disabled={busy}>{busy ? 'Signing in...' : 'Log in'}</button></form><p className="auth-foot">New to linkcord? <Link to="/signup">Create an account</Link></p></section></div></main>
}
