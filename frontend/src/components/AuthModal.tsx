import { AnimatePresence, motion } from 'framer-motion'
import { Lock, Mail, User, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { loginUser, registerUser } from '../services/api'
import type { UserProfile } from '../types/analysis'

interface AuthModalProps {
  open: boolean
  onClose: () => void
  onSuccess: (user: UserProfile, token: string) => void
}

export function AuthModal({ open, onClose, onSuccess }: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('')
  const [fullName, setFullName] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const res =
        mode === 'login'
          ? await loginUser(email, password)
          : await registerUser(email, fullName, password)
      localStorage.setItem('stockpilot_token', res.access_token)
      onSuccess(res.user, res.access_token)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.')
    } finally {
      setLoading(false)
    }
  }

  const handleDemoLogin = async () => {
    setLoading(true)
    setError(null)
    try {
      let res
      try {
        res = await loginUser('demo@stockpilot.in', 'Demo@1234')
      } catch {
        res = await registerUser('demo@stockpilot.in', 'Demo Investor', 'Demo@1234')
      }
      localStorage.setItem('stockpilot_token', res.access_token)
      onSuccess(res.user, res.access_token)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo login failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            className="atelier-panel w-full max-w-md rounded-2xl p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[var(--sp-border)] pb-4">
              <div>
                <h2 className="text-lg font-bold text-[var(--sp-text)]">
                  {mode === 'login' ? 'Sign in to StockPilot' : 'Create StockPilot Account'}
                </h2>
                <p className="text-xs text-[var(--sp-text-muted)]">
                  {mode === 'login'
                    ? 'Access your saved watchlists, predictions, and virtual portfolio.'
                    : 'Start with ₹1,00,000 virtual trading capital.'}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1.5 text-[var(--sp-text-muted)] hover:bg-[var(--sp-surface-hover)] hover:text-[var(--sp-text)]"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <button
              type="button"
              disabled={loading}
              onClick={() => void handleDemoLogin()}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-[#00B386]/40 bg-[#00B386]/10 py-2.5 text-xs font-bold text-[#00B386] transition-colors hover:bg-[#00B386]/20 disabled:opacity-50"
            >
              Continue with Demo Investor Account (₹1,00,000)
            </button>

            <div className="my-4 flex items-center gap-3 text-[10px] font-semibold tracking-wider text-[var(--sp-text-muted)] uppercase">
              <div className="h-px flex-1 bg-[var(--sp-border)]" />
              <span>or use email</span>
              <div className="h-px flex-1 bg-[var(--sp-border)]" />
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">Full Name</label>
                  <div className="relative">
                    <User className="absolute top-2.5 left-3 h-4 w-4 text-slate-500" />
                    <input
                      type="text"
                      required
                      minLength={2}
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Roushan Kumar"
                      className="w-full rounded-lg border border-slate-700 bg-[#0B1120] py-2 pr-3 pl-9 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">Email Address</label>
                <div className="relative">
                  <Mail className="absolute top-2.5 left-3 h-4 w-4 text-slate-500" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-lg border border-slate-700 bg-[#0B1120] py-2 pr-3 pl-9 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">Password</label>
                <div className="relative">
                  <Lock className="absolute top-2.5 left-3 h-4 w-4 text-slate-500" />
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="w-full rounded-lg border border-slate-700 bg-[#0B1120] py-2 pr-3 pl-9 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              {error && (
                <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                  {error}
                </div>
              )}

              <motion.button
                type="submit"
                whileTap={{ scale: 0.98 }}
                disabled={loading}
                className="w-full rounded-xl bg-[#00B386] py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#009973] disabled:opacity-50"
              >
                {loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
              </motion.button>
            </form>

            <div className="mt-4 text-center text-xs text-slate-400">
              {mode === 'login' ? (
                <>
                  Don&apos;t have an account?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode('register')
                      setError(null)
                    }}
                    className="font-semibold text-emerald-400 hover:underline"
                  >
                    Register
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login')
                      setError(null)
                    }}
                    className="font-semibold text-emerald-400 hover:underline"
                  >
                    Sign In
                  </button>
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
