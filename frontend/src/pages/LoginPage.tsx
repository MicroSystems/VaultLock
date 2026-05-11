import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import { authApi } from '@/api'
import { Lock, Eye, EyeOff, Shield } from 'lucide-react'
import toast from 'react-hot-toast'

export default function LoginPage() {
  const { setAuth } = useAuthStore()
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [rememberMe, setRememberMe] = useState(false)

  // Load saved email on mount
  useEffect(() => {
    const savedEmail = localStorage.getItem('vaultlock_remember_email')
    if (savedEmail) {
      setForm(p => ({ ...p, email: savedEmail }))
      setRememberMe(true)
    }
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrors({})
    setIsLoading(true)

    try {
      const res = await authApi.login(form)
      setAuth(res.data.user, res.data.token)

      // Remember email if checkbox is checked
      if (rememberMe) {
        localStorage.setItem('vaultlock_remember_email', form.email)
      } else {
        localStorage.removeItem('vaultlock_remember_email')
      }

      toast.success('Welcome back!')
      navigate('/vault')
    } catch (err: any) {
      const data = err.response?.data
      if (data?.errors) {
        setErrors(data.errors)
      } else {
        setErrors({ email: data?.message ?? 'Invalid credentials' })
      }
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-primary flex items-center justify-center p-4">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-claude-500/5 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-claude-700/5 rounded-full blur-3xl" />
      </div>

      <div className="relative w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-claude-600 rounded-2xl mb-4 shadow-lg shadow-claude-900/30 dark:shadow-claude-900/50">
            <Lock className="w-7 h-7 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-primary tracking-tight">VaultLock</h1>
          <p className="text-sm text-tertiary mt-1">Sign in to your password vault</p>
        </div>

        <div className="bg-elevated border border-subtle rounded-2xl p-6 shadow-2xl">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-secondary mb-1.5">Email address</label>
              <input
                type="email"
                value={form.email}
                onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
                placeholder="you@example.com"
                className="claude-input"
                required
                autoComplete="email"
                autoFocus
              />
              {errors.email && <p className="text-xs text-red-400 mt-1">{errors.email}</p>}
            </div>

            <div className="flex items-center">
              <input
                type="checkbox"
                id="rememberMe"
                checked={rememberMe}
                onChange={e => setRememberMe(e.target.checked)}
                className="w-4 h-4 rounded border-subtle text-claude-500 focus:ring-claude-500 cursor-pointer"
              />
              <label htmlFor="rememberMe" className="ml-2 text-sm text-tertiary cursor-pointer">
                Remember me
              </label>
            </div>

            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="text-xs font-medium text-secondary">Password</label>
                <Link to="/forgot-password" className="text-xs text-claude-500 dark:text-claude-400 hover:text-claude-600 dark:hover:text-claude-300 transition-colors">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={form.password}
                  onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
                  placeholder="Your master password"
                  className="claude-input pr-10"
                  required
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-primary transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && <p className="text-xs text-red-400 mt-1">{errors.password}</p>}
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="claude-btn-primary w-full py-3 mt-2"
            >
              {isLoading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className="mt-5 pt-5 border-t border-subtle text-center">
            <p className="text-sm text-tertiary">
              Don't have an account?{' '}
              <Link to="/register" className="text-claude-500 dark:text-claude-400 hover:text-claude-600 dark:hover:text-claude-300 font-medium transition-colors">
                Create one
              </Link>
            </p>
          </div>
        </div>

        <div className="flex items-center justify-center gap-2 mt-5 text-xs text-muted">
          <Shield className="w-3.5 h-3.5" />
          <span>AES-256 encrypted · Zero-knowledge architecture</span>
        </div>
      </div>
    </div>
  )
}
