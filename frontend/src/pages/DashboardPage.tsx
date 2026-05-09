import { useEffect, useState } from 'react'
import { useVaultStore } from '@/store/vaultStore'
import { useAuthStore } from '@/store/authStore'
import { auditApi } from '@/api'
import { Shield, Key, Star, AlertTriangle, Activity, TrendingUp, Clock } from 'lucide-react'
import PasswordStrengthMeter from '@/components/ui/PasswordStrengthMeter'
import { formatDistanceToNow } from 'date-fns'
import clsx from 'clsx'

interface Stats {
  total_logins: number
  password_reveals: number
  failed_logins: number
  recent_activity: any[]
}

const ACTION_LABELS: Record<string, { label: string; color: string }> = {
  login_success: { label: 'Login', color: 'text-emerald-400' },
  logout: { label: 'Logout', color: 'text-gray-400 dark:text-surface-400' },
  password_created: { label: 'Password Added', color: 'text-claude-400' },
  password_updated: { label: 'Password Updated', color: 'text-blue-400' },
  password_revealed: { label: 'Password Viewed', color: 'text-amber-400' },
  login_failed: { label: 'Failed Login', color: 'text-red-400' },
}

export default function DashboardPage() {
  const { user } = useAuthStore()
  const { entries, vaults, totalEntries, fetchEntries, fetchVaults } = useVaultStore()
  const [stats, setStats] = useState<Stats | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      try {
        await Promise.all([fetchEntries({ per_page: 100 }), fetchVaults()])
        const res = await auditApi.stats()
        setStats(res.data)
      } finally {
        setIsLoading(false)
      }
    }
    load()
  }, [])

  const weakPasswords = entries.filter(e => e.password_strength < 40).length
  const strongPasswords = entries.filter(e => e.password_strength >= 80).length
  const favorites = entries.filter(e => e.is_favorite).length
  const expired = entries.filter(e => e.is_expired).length
  const avgStrength = entries.length
    ? Math.round(entries.reduce((s, e) => s + e.password_strength, 0) / entries.length)
    : 0

  const securityGrade = avgStrength >= 80 ? 'A' : avgStrength >= 60 ? 'B' : avgStrength >= 40 ? 'C' : 'D'
  const gradeColor = { A: 'text-green-400', B: 'text-emerald-400', C: 'text-amber-400', D: 'text-red-400' }[securityGrade]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
          Welcome back, {user?.name?.split(' ')[0]}
        </h1>
        <p className="text-sm text-gray-500 dark:text-surface-400 mt-0.5">Here's your vault overview</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Passwords', value: totalEntries, icon: Key, color: 'claude' },
          { label: 'Favorites', value: favorites, icon: Star, color: 'amber' },
          { label: 'Weak Passwords', value: weakPasswords, icon: AlertTriangle, color: 'red' },
          { label: 'Vaults', value: vaults.length, icon: Shield, color: 'emerald' },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="claude-card p-4">
            <div className="flex items-center justify-between mb-3">
              <div className={clsx(
                'w-8 h-8 rounded-lg flex items-center justify-center',
                color === 'claude' && 'bg-claude-500/10',
                color === 'amber' && 'bg-amber-500/10',
                color === 'red' && 'bg-red-500/10',
                color === 'emerald' && 'bg-emerald-500/10',
              )}>
                <Icon className={clsx(
                  'w-4 h-4',
                  color === 'claude' && 'text-claude-400',
                  color === 'amber' && 'text-amber-400',
                  color === 'red' && 'text-red-400',
                  color === 'emerald' && 'text-emerald-400',
                )} />
              </div>
              <span className="text-2xl font-semibold text-gray-900 dark:text-gray-100">{isLoading ? '—' : value}</span>
            </div>
            <p className="text-xs text-gray-500 dark:text-surface-500">{label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="claude-card p-5 lg:col-span-1">
          <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-200 mb-4 flex items-center gap-2">
            <Shield className="w-4 h-4 text-claude-500 dark:text-claude-400" />
            Security Score
          </h2>
          <div className="flex flex-col items-center py-4">
            <div className={clsx('text-7xl font-bold mb-2 font-mono', gradeColor)}>
              {securityGrade}
            </div>
            <p className="text-sm text-gray-500 dark:text-surface-500">Average vault strength</p>
            <div className="w-full mt-4">
              <PasswordStrengthMeter strength={avgStrength} />
            </div>
          </div>
          <div className="space-y-2 mt-2">
            <div className="flex justify-between text-xs">
              <span className="text-gray-500 dark:text-surface-500">Strong passwords</span>
              <span className="text-emerald-400 font-medium">{strongPasswords}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-gray-500 dark:text-surface-500">Weak passwords</span>
              <span className="text-red-400 font-medium">{weakPasswords}</span>
            </div>
            {expired > 0 && (
              <div className="flex justify-between text-xs">
                <span className="text-gray-500 dark:text-surface-500">Expired passwords</span>
                <span className="text-red-400 font-medium">{expired}</span>
              </div>
            )}
          </div>
        </div>

        <div className="claude-card p-5 lg:col-span-1">
          <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-200 mb-4 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-claude-500 dark:text-claude-400" />
            Vaults
          </h2>
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map(i => <div key={i} className="h-8 bg-gray-100 dark:bg-surface-800/40 rounded animate-pulse" />)}
            </div>
          ) : vaults.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-surface-600">No vaults found</p>
          ) : (
            <div className="space-y-3">
              {vaults.map(vault => {
                const count = vault.password_entries_count ?? 0
                const pct = totalEntries > 0 ? (count / totalEntries) * 100 : 0
                return (
                  <div key={vault.id}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-gray-700 dark:text-gray-300 flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: vault.color }} />
                        {vault.name}
                      </span>
                      <span className="text-gray-500 dark:text-surface-500">{count}</span>
                    </div>
                    <div className="h-1 bg-gray-200 dark:bg-surface-800/60 rounded-full">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${pct}%`, backgroundColor: vault.color }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        <div className="claude-card p-5 lg:col-span-1">
          <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-200 mb-4 flex items-center gap-2">
            <Activity className="w-4 h-4 text-claude-500 dark:text-claude-400" />
            Recent Activity
          </h2>
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4].map(i => <div key={i} className="h-10 bg-gray-100 dark:bg-surface-800/40 rounded animate-pulse" />)}
            </div>
          ) : stats?.recent_activity?.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-surface-600">No recent activity</p>
          ) : (
            <div className="space-y-2">
              {stats?.recent_activity?.map((log: any) => {
                const info = ACTION_LABELS[log.action] ?? { label: log.action, color: 'text-surface-400' }
                return (
                  <div key={log.id} className="flex items-start gap-3 py-2 border-b border-gray-200 dark:border-surface-800/30 last:border-0">
                    <Clock className="w-3.5 h-3.5 text-gray-400 dark:text-surface-600 mt-0.5 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className={clsx('text-xs font-medium', info.color)}>{info.label}</p>
                      <p className="text-xs text-gray-400 dark:text-surface-600">
                        {formatDistanceToNow(new Date(log.created_at), { addSuffix: true })}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {stats && (
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: 'Logins (30d)', value: stats.total_logins, color: 'text-emerald-400' },
            { label: 'Password Views (30d)', value: stats.password_reveals, color: 'text-claude-400' },
            { label: 'Failed Logins (30d)', value: stats.failed_logins, color: 'text-red-400' },
          ].map(({ label, value, color }) => (
            <div key={label} className="claude-card p-4 text-center">
              <p className={clsx('text-3xl font-semibold', color)}>{value}</p>
              <p className="text-xs text-gray-500 dark:text-surface-500 mt-1">{label}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
