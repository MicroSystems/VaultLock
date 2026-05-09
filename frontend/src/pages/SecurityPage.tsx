import { useEffect, useState } from 'react'
import { auditApi } from '@/api'
import { Activity, Shield, AlertTriangle, Clock } from 'lucide-react'
import { formatDistanceToNow, format } from 'date-fns'
import clsx from 'clsx'

const ACTION_CONFIG: Record<string, { label: string; color: string; risk: string }> = {
  login_success:     { label: 'Successful Login',    color: 'emerald', risk: 'low' },
  logout:            { label: 'Logout',              color: 'gray',    risk: 'low' },
  logout_all_devices:{ label: 'Logout All Devices',   color: 'amber',  risk: 'medium' },
  password_created:  { label: 'Password Created',    color: 'violet',  risk: 'low' },
  password_updated:  { label: 'Password Updated',    color: 'blue',    risk: 'low' },
  password_revealed: { label: 'Password Revealed',   color: 'amber',   risk: 'medium' },
  login_failed:      { label: 'Failed Login Attempt', color: 'red',    risk: 'high' },
  user_registered:   { label: 'Account Created',     color: 'emerald', risk: 'low' },
}

export default function SecurityPage() {
  const [logs, setLogs] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [filter, setFilter] = useState('all')

  useEffect(() => {
    auditApi.list()
      .then(res => setLogs(res.data.data?.data ?? []))
      .finally(() => setIsLoading(false))
  }, [])

  const filteredLogs = filter === 'all'
    ? logs
    : logs.filter(l => l.risk_level === filter)

  const riskCounts = {
    high: logs.filter(l => l.risk_level === 'high').length,
    medium: logs.filter(l => l.risk_level === 'medium').length,
    low: logs.filter(l => l.risk_level === 'low').length,
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-gray-100">Security Activity</h1>
        <p className="text-sm text-surface-400 mt-0.5">Monitor account security and access history</p>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'High Risk', count: riskCounts.high, color: 'red', icon: AlertTriangle },
          { label: 'Medium Risk', count: riskCounts.medium, color: 'amber', icon: Shield },
          { label: 'Low Risk', count: riskCounts.low, color: 'emerald', icon: Activity },
        ].map(({ label, count, color, icon: Icon }) => (
          <div key={label} className="claude-card p-4">
            <div className="flex items-center justify-between mb-2">
              <Icon className={clsx(
                'w-4 h-4',
                color === 'red' && 'text-red-400',
                color === 'amber' && 'text-amber-400',
                color === 'emerald' && 'text-emerald-400',
              )} />
              <span className={clsx(
                'text-2xl font-semibold',
                color === 'red' && 'text-red-400',
                color === 'amber' && 'text-amber-400',
                color === 'emerald' && 'text-emerald-400',
              )}>{count}</span>
            </div>
            <p className="text-xs text-surface-500">{label}</p>
          </div>
        ))}
      </div>

      <div className="flex gap-1 bg-gray-100 dark:bg-surface-900/60 border border-gray-200 dark:border-surface-700/25 rounded-lg p-1 w-fit">
        {['all', 'high', 'medium', 'low'].map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={clsx(
              'claude-tab capitalize',
              filter === f && 'claude-tab-active'
            )}
          >
            {f === 'all' ? 'All Events' : `${f} Risk`}
          </button>
        ))}
      </div>

      <div className="claude-card overflow-hidden">
        {isLoading ? (
          <div className="p-6 space-y-3">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-12 bg-gray-100 dark:bg-surface-800/40 rounded animate-pulse" />
            ))}
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <Activity className="w-10 h-10 text-gray-300 dark:text-surface-700 mb-3" />
            <p className="text-sm text-gray-500 dark:text-surface-500">No security events found</p>
          </div>
        ) : (
          <div className="divide-y divide-surface-800/30">
            <div className="grid grid-cols-12 gap-3 px-4 py-2.5 text-xs font-medium text-gray-400 dark:text-surface-600 uppercase tracking-wider bg-gray-50 dark:bg-surface-900/40">
              <div className="col-span-1">Risk</div>
              <div className="col-span-4">Event</div>
              <div className="col-span-3">IP Address</div>
              <div className="col-span-2">Device</div>
              <div className="col-span-2">Time</div>
            </div>

            {filteredLogs.map((log: any) => {
              const config = ACTION_CONFIG[log.action] ?? {
                label: log.action, color: 'gray', risk: log.risk_level
              }
              return (
                <div key={log.id} className="grid grid-cols-12 gap-3 px-4 py-3 hover:bg-surface-800/20 transition-colors">
                  <div className="col-span-1 flex items-center">
                    <span className={clsx(
                      'inline-flex items-center justify-center w-5 h-5 rounded text-xs font-bold',
                      log.risk_level === 'high' && 'bg-red-500/20 text-red-400',
                      log.risk_level === 'medium' && 'bg-amber-500/20 text-amber-400',
                      log.risk_level === 'low' && 'bg-emerald-500/10 text-emerald-600',
                    )}>
                      {log.risk_level === 'high' ? '!' : log.risk_level === 'medium' ? '~' : '\u00B7'}
                    </span>
                  </div>
                  <div className="col-span-4 flex items-center">
                    <span className={clsx(
                      'text-sm font-medium',
                      config.color === 'emerald' && 'text-emerald-400',
                      config.color === 'gray' && 'text-surface-400',
                      config.color === 'amber' && 'text-amber-400',
                      config.color === 'violet' && 'text-claude-400',
                      config.color === 'blue' && 'text-blue-400',
                      config.color === 'red' && 'text-red-400',
                    )}>
                      {config.label}
                    </span>
                    {log.metadata?.title && (
                      <span className="ml-2 text-xs text-surface-600 truncate">— {log.metadata.title}</span>
                    )}
                  </div>
                  <div className="col-span-3 flex items-center">
                    <span className="text-xs font-mono text-surface-500">{log.ip_address ?? '—'}</span>
                  </div>
                  <div className="col-span-2 flex items-center">
                    <span className="text-xs text-surface-600 truncate">
                      {log.user_agent ? log.user_agent.split(' ')[0] : '—'}
                    </span>
                  </div>
                  <div className="col-span-2 flex items-center">
                    <Clock className="w-3 h-3 text-surface-600 mr-1.5 flex-shrink-0" />
                    <span className="text-xs text-surface-500" title={format(new Date(log.created_at), 'PPpp')}>
                      {formatDistanceToNow(new Date(log.created_at), { addSuffix: true })}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
