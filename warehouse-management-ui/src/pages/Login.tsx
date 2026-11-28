import { Eye, EyeOff, Warehouse } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'

import { homePathFor, useAuth } from '../context/AuthContext'

export default function Login() {
  const { login, isAuthenticated, user } = useAuth()
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  if (isAuthenticated && user) {
    return <Navigate to={homePathFor(user.role)} replace />
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!username.trim() || !password) {
      setError('Username and password are required.')
      return
    }
    setLoading(true)
    setError(null)
    try {
      const signedIn = await login(username.trim(), password)
      navigate(homePathFor(signedIn.role), { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_0.9fr]">
      <section className="relative hidden overflow-hidden bg-ink-900 lg:block">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(245,185,66,0.16),transparent_32%),radial-gradient(circle_at_bottom_right,rgba(16,185,129,0.12),transparent_28%)]" />
        <div className="relative flex h-full flex-col justify-between p-12">
          <p className="text-sm font-semibold tracking-[0.28em] text-amber-300 uppercase">
            Industrial operations
          </p>
          <div>
            <h1 className="max-w-lg text-5xl font-semibold tracking-tight text-white">
              Warehouse Management System
            </h1>
            <p className="mt-5 max-w-md text-lg text-slate-400">
              Monitor occupancy, load and unload pallets, and inspect shuttle status from a single control surface.
            </p>
          </div>
          <p className="text-sm text-slate-500">Connected to the live Django API. No mock occupancy data.</p>
        </div>
      </section>
      <section className="flex items-center justify-center bg-ink-950 px-6 py-12">
        <form onSubmit={handleSubmit} className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3">
            <div className="rounded-2xl bg-amber-400 p-3 text-ink-950">
              <Warehouse size={24} aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm text-slate-400">Sign in</p>
              <h2 className="text-2xl font-semibold text-white">Operator access</h2>
            </div>
          </div>
          <label className="block">
            <span className="mb-1.5 block text-sm text-slate-300">Username</span>
            <input
              className="w-full rounded-xl border border-white/10 bg-ink-800 px-3 py-3 text-white outline-none focus:border-amber-400"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              autoComplete="username"
              name="username"
            />
          </label>
          <div className="mt-4">
            <label htmlFor="login-password" className="mb-1.5 block text-sm text-slate-300">Password</label>
            <div className="relative">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                className="w-full rounded-xl border border-white/10 bg-ink-800 px-3 py-3 pr-12 text-white outline-none focus:border-amber-400"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
                name="password"
              />
              <button
                type="button"
                className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 hover:text-white"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>
          {error ? (
            <p className="mt-4 rounded-xl border border-red-400/20 bg-red-950/40 px-3 py-2 text-sm text-red-200" role="alert">
              {error}
            </p>
          ) : null}
          <button
            type="submit"
            className="mt-6 w-full rounded-xl bg-amber-400 py-3 text-sm font-semibold text-ink-950 hover:bg-amber-300 disabled:opacity-60"
            disabled={loading}
          >
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
      </section>
    </div>
  )
}
