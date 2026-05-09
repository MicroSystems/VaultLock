import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import { authApi, passwordApi } from '@/api'
import PasswordStrengthMeter from '@/components/ui/PasswordStrengthMeter'
import { Lock, Eye, EyeOff, Shield, Check } from 'lucide-react'
import toast from 'react-hot-toast'

const REQUIREMENTS = [
  { label: 'At least 12 characters', test: (p: string) => p.length >= 12 },
  { label: 'Uppercase letter', test: (p: string) => /[A-Z]/.test(p) },
  { label: 'Lowercase letter', test: (p: string) => /[a-z]/.test(p) },
  { label: 'Number', test: (p: string) => /[0-9]/.test(p) },
]

export default function RegisterPage() {
  const { setAuth } = useAuthStore()
  const navigate = useNavigate()
  const [form, setForm] = useState({
    name: '', email: '', password: '', password_confirmation: ''
  })
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [errors, setErrors] = useState<Record<string, string[]>>({})
  const [strength, setStrength] = useState(0)

  const handleChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setForm(p => ({ ...p, [name]: value }))
    if (name === 'password' && value.length > 0) {
      try {
        const res = await passwordApi.checkStrength(value)
        setStrength(res.data.strength)
      } catch {}
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrors({})

    if (form.password !== form.password_confirmation) {
      setErrors({ password_confirmation: ['Passwords do not match'] })
      return
    }

    setIsLoading(true)
    try {
      const res = await authApi.register(form)
      setAuth(res.data.user, res.data.token)
      toast.success('Account created! Welcome to VaultLock.')
      navigate('/vault')
    } catch (err: any) {
      const data = err.response?.data
      if (data?.errors) setErrors(data.errors)
      else toast.error(data?.message ?? 'Registration failed')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-primary flex items-center justify-center p-4">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/3 right-1/3 w-96 h-96 bg-claude-500/5 rounded-full blur-3xl" />
      </div>

      <div className="relative w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-claude-600 rounded-2xl mb-4 shadow-lg shadow-claude-900/30 dark:shadow-claude-900/50">
            <Lock className="w-7 h-7 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-primary tracking-tight">Create account</h1>
          <p className="text-sm text-tertiary mt-1">Start protecting your passwords</p>
        </div>

        <div className="bg-elevated border border-subtle rounded-2xl p-6 shadow-2xl">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-secondary mb-1.5">Full name</label>
              <input
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="John Smith"
                className="claude-input"
                required
                autoFocus
              />
              {errors.name && <p className="text-xs text-red-400 mt-1">{errors.name[0]}</p>}
            </div>

            <div>
              <label className="block text-xs font-medium text-secondary mb-1.5">Email address</label>
              <input
                name="email"
                type="email"
                value={form.email}
                onChange={handleChange}
                placeholder="you@example.com"
                className="claude-input"
                required
              />
              {errors.email && <p className="text-xs text-red-400 mt-1">{errors.email[0]}</p>}
            </div>

            <div>
              <label className="block text-xs font-medium text-secondary mb-1.5">Master password</label>
              <div className="relative">
                <input
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  value={form.password}
                  onChange={handleChange}
                  placeholder="Create a strong password"
                  className="claude-input pr-10"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-primary transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && <p className="text-xs text-red-400 mt-1">{errors.password[0]}</p>}

              {form.password && (
                <div className="mt-2 space-y-2">
                  <PasswordStrengthMeter strength={strength} size="sm" />
                  <div className="grid grid-cols-2 gap-1">
                    {REQUIREMENTS.map(req => (
                      <div key={req.label} className="flex items-center gap-1.5">
                        <Check className={`w-3 h-3 ${req.test(form.password) ? 'text-emerald-400' : 'text-muted'}`} />
                        <span className={`text-xs ${req.test(form.password) ? 'text-secondary' : 'text-muted'}`}>
                          {req.label}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-secondary mb-1.5">Confirm password</label>
              <input
                name="password_confirmation"
                type="password"
                value={form.password_confirmation}
                onChange={handleChange}
                placeholder="Repeat your password"
                className="claude-input"
                required
              />
              {errors.password_confirmation && (
                <p className="text-xs text-red-400 mt-1">{errors.password_confirmation[0]}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="claude-btn-primary w-full py-3 mt-2"
            >
              {isLoading ? 'Creating account...' : 'Create Account'}
            </button>
          </form>

          <div className="mt-5 pt-5 border-t border-subtle text-center">
            <p className="text-sm text-tertiary">
              Already have an account?{' '}
              <Link to="/login" className="text-claude-500 dark:text-claude-400 hover:text-claude-600 dark:hover:text-claude-300 font-medium transition-colors">
                Sign in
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
