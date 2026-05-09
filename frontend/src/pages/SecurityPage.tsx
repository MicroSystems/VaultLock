import { useEffect, useState } from 'react'
import { auditApi } from '@/api'
import { Activity, Shield, AlertTriangle, Clock, Monitor } from 'lucide-react'
import { formatDistanceToNow, format } from 'date-fns'
import clsx from 'clsx'

const ACTION_CONFIG: Record<string, { label: string; color: string; risk: string }> = {
  login_success:    { label: 'Successful Login',    color: 'emerald', risk: 'low' },
  logout:           { label: 'Logout',              color: 'gray',    risk: 'low' },
  logout_all_devices: { label: 'Logout All Devices', color: 'amber', risk: 'medium' },
  password_created: { label: 'Password Created',    color: 'claude',  risk: 'low' },
  password_updated: { label: 'Password Updated',    color: 'blue',    risk: 'low' },
  password_revealed:{ label: 'Password Revealed',   color: 'amber',   risk: 'medium' },
  login_failed:     { label: 'Failed Login Attempt', color: 'red',    risk: 'high' },
  user_registered:  { label: 'Account Created',     color: 'emerald', risk: 'low' },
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
        <h1 className="text-xl font-bold text-primary">Security Activity</h1>
        <p className="text-sm text-tertiary mt-0.5">Monitor account security and access history</p>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'High Risk Events', count: riskCounts.high, color: 'text-red-400', bg: 'bg-red-500/10', icon: AlertTriangle },
          { label: 'Medium Risk Events', count: riskCounts.medium, color: 'text-amber-400', bg: 'bg-amber-500/10', icon: Shield },
          { label: 'Low Risk Events', count: riskCounts.low, color: 'text-emerald-400', bg: 'bg-emerald-500/10', icon: Activity },
        ].map(({ label, count, color, bg, icon: Icon }) => (
          <div key={label} className="claude-card p-4">
            <div className="flex items-center justify-between mb-2">
              <Icon className={clsx('w-4 h-4', color)} />
              <span className={clsx('text-2xl font-bold', color)}>{count}</span>
            </div>
            <p className="text-xs text-tertiary">{label}</p>
          </div>
        ))}
      </div>

      <div className="flex gap-1 bg-secondary border border-subtle rounded-lg p-1 w-fit">
        {['all', 'high', 'medium', 'low'].map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={clsx(
              'px-3 py-1.5 rounded-md text-xs font-medium capitalize transition-all duration-150',
              filter === f
                ? 'bg-claude-500/15 text-claude-500 dark:text-claude-400 border border-claude-500/20'
                : 'text-tertiary hover:text-primary'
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
              <div key={i} className="h-12 bg-tertiary/60 rounded animate-pulse" />
            ))}
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <Activity className="w-10 h-10 text-muted mb-3" />
            <p className="text-sm text-tertiary">No security events found</p>
          </div>
        ) : (
          <div className="divide-y divide-subtle">
            <div className="grid grid-cols-12 gap-3 px-4 py-2.5 text-xs font-medium text-muted uppercase tracking-wider bg-secondary/40">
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
                <div key={log.id} className="grid grid-cols-12 gap-3 px-4 py-3 hover:bg-hover transition-colors">
                  <div className="col-span-1 flex items-center">
                    <span className={clsx(
                      'inline-flex items-center justify-center w-5 h-5 rounded text-xs font-bold',
                      log.risk_level === 'high' && 'bg-red-500/20 text-red-400',
                      log.risk_level === 'medium' && 'bg-amber-500/20 text-amber-400',
                      log.risk_level === 'low' && 'bg-emerald-500/10 text-emerald-500',
                    )}>
                      {log.risk_level === 'high' ? '!' : log.risk_level === 'medium' ? '~' : '\u00B7'}
                    </span>
                  </div>
                  <div className="col-span-4 flex items-center">
                    <span className={clsx('text-sm font-medium', `text-${config.color}-400`)}>
                      {config.label}
                    </span>
                    {log.metadata?.title && (
                      <span className="ml-2 text-xs text-muted truncate">— {log.metadata.title}</span>
                    )}
                  </div>
                  <div className="col-span-3 flex items-center">
                    <span className="text-xs font-mono text-tertiary">{log.ip_address ?? '—'}</span>
                  </div>
                  <div className="col-span-2 flex items-center">
                    <Monitor className="w-3 h-3 text-muted mr-1.5 flex-shrink-0" />
                    <span className="text-xs text-muted truncate">
                      {log.user_agent ? log.user_agent.split(' ')[0] : '—'}
                    </span>
                  </div>
                  <div className="col-span-2 flex items-center">
                    <Clock className="w-3 h-3 text-muted mr-1.5 flex-shrink-0" />
                    <span className="text-xs text-tertiary" title={format(new Date(log.created_at), 'PPpp')}>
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
