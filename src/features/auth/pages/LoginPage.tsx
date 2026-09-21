import React, { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { Sparkles, Mail, Lock, ArrowRight, Loader2, CheckCircle, AlertCircle } from 'lucide-react'
import { Card } from '@/components/common/Card'
import { Button } from '@/components/common/Button'
import { useAuth } from '../hooks/useAuth'

type AuthMode = 'signin' | 'signup' | 'magic_link'

export const LoginPage: React.FC = () => {
  const { user, signInWithPassword, signUp, signInWithOtp } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [mode, setMode] = useState<AuthMode>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)

  const from = (location.state as { from?: { pathname: string } })?.from?.pathname || '/'

  // Redirect if already authenticated
  useEffect(() => {
    if (user) {
      navigate(from, { replace: true })
    }
  }, [user, navigate, from])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)
    setSuccessMsg(null)
    setSubmitting(true)

    try {
      if (mode === 'magic_link') {
        if (!email.trim()) {
          setErrorMsg('Please enter your email address.')
          setSubmitting(false)
          return
        }

        const { error } = await signInWithOtp(email)
        if (error) {
          setErrorMsg(error.message)
        } else {
          setSuccessMsg(`Magic link sent! Check your inbox at ${email} to sign in.`)
        }
      } else if (mode === 'signin') {
        if (!email.trim() || !password) {
          setErrorMsg('Please enter both email and password.')
          setSubmitting(false)
          return
        }

        const { error } = await signInWithPassword(email, password)
        if (error) {
          setErrorMsg(error.message)
        } else {
          navigate(from, { replace: true })
        }
      } else if (mode === 'signup') {
        if (!email.trim() || !password) {
          setErrorMsg('Please enter both email and password.')
          setSubmitting(false)
          return
        }
        if (password.length < 6) {
          setErrorMsg('Password should be at least 6 characters.')
          setSubmitting(false)
          return
        }

        const { error, user: createdUser } = await signUp(email, password)
        if (error) {
          setErrorMsg(error.message)
        } else if (createdUser && !createdUser.identities?.length) {
          setErrorMsg('An account with this email already exists. Try signing in.')
        } else {
          setSuccessMsg('Account created! Check your email to confirm your account or sign in.')
        }
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'An unexpected error occurred.'
      setErrorMsg(message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-950 px-4 py-12 text-slate-100 selection:bg-indigo-500/30 selection:text-indigo-200">
      {/* Background glow effects */}
      <div className="pointer-events-none fixed inset-0 flex items-center justify-center">
        <div className="h-96 w-96 rounded-full bg-indigo-600/10 blur-3xl" />
        <div className="h-80 w-80 rounded-full bg-cyan-500/5 blur-3xl" />
      </div>

      <div className="relative w-full max-w-md">
        {/* Brand header */}
        <div className="mb-8 text-center">
          <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-tr from-indigo-600 to-cyan-400 text-white shadow-xl shadow-indigo-600/25">
            <Sparkles className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-white">DeepFocus</h1>
          <p className="mt-1 text-xs text-slate-400">
            Sign in to access your personal study organizer
          </p>
        </div>

        {/* Authentication Card */}
        <Card className="border-slate-800 bg-slate-900/80 p-8 backdrop-blur-xl shadow-2xl shadow-black/60">
          {/* Mode Switcher */}
          <div className="mb-6 grid grid-cols-2 rounded-xl bg-slate-950/80 p-1 border border-slate-800">
            <button
              type="button"
              onClick={() => {
                setMode('signin')
                setErrorMsg(null)
                setSuccessMsg(null)
              }}
              className={`rounded-lg py-1.5 text-xs font-semibold transition cursor-pointer ${
                mode === 'signin' || mode === 'signup'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Password
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('magic_link')
                setErrorMsg(null)
                setSuccessMsg(null)
              }}
              className={`rounded-lg py-1.5 text-xs font-semibold transition cursor-pointer ${
                mode === 'magic_link'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Magic Link
            </button>
          </div>

          {/* Feedback messages */}
          {errorMsg && (
            <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-300">
              <CheckCircle className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Email Address
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
                  <Mail className="h-4 w-4" />
                </div>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@university.edu"
                  required
                  className="w-full rounded-xl border border-slate-700/80 bg-slate-950/60 py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>
            </div>

            {mode !== 'magic_link' && (
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">Password</label>
                <div className="relative">
                  <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
                    <Lock className="h-4 w-4" />
                  </div>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    className="w-full rounded-xl border border-slate-700/80 bg-slate-950/60 py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
              </div>
            )}

            <Button
              type="submit"
              variant="primary"
              disabled={submitting}
              className="mt-2 w-full py-2.5"
              icon={
                submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ArrowRight className="h-4 w-4" />
                )
              }
            >
              {submitting
                ? 'Processing...'
                : mode === 'magic_link'
                  ? 'Send Magic Link'
                  : mode === 'signin'
                    ? 'Sign In'
                    : 'Create Account'}
            </Button>
          </form>

          {/* Toggle between Sign In / Sign Up when on password mode */}
          {mode !== 'magic_link' && (
            <div className="mt-6 border-t border-slate-800/80 pt-4 text-center text-xs text-slate-400">
              {mode === 'signin' ? (
                <>
                  First time here?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode('signup')
                      setErrorMsg(null)
                      setSuccessMsg(null)
                    }}
                    className="font-medium text-indigo-400 hover:text-indigo-300 cursor-pointer"
                  >
                    Create an account
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode('signin')
                      setErrorMsg(null)
                      setSuccessMsg(null)
                    }}
                    className="font-medium text-indigo-400 hover:text-indigo-300 cursor-pointer"
                  >
                    Sign in
                  </button>
                </>
              )}
            </div>
          )}

          {mode === 'magic_link' && (
            <div className="mt-6 border-t border-slate-800/80 pt-4 text-center text-xs text-slate-400">
              Passwordless authentication. We will email you a one-click login link.
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
