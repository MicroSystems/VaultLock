import { useState } from 'react'
import { useAuthStore } from '@/store/authStore'
import { authApi } from '@/api'
import api from '@/api'
import toast from 'react-hot-toast'
import { User, Lock, Bell, Shield, LogOut } from 'lucide-react'
import clsx from 'clsx'

type Tab = 'profile' | 'security' | 'notifications'

export default function SettingsPage() {
  const { user, fetchMe, clearAuth } = useAuthStore()
  const [tab, setTab] = useState<Tab>('profile')
  const [isSaving, setIsSaving] = useState(false)

  const [profile, setProfile] = useState({ name: user?.name ?? '', email: user?.email ?? '' })
  const [passwords, setPasswords] = useState({ current_password: '', password: '', password_confirmation: '' })

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSaving(true)
    try {
      await api.put('/user/profile', profile)
      await fetchMe()
      toast.success('Profile updated!')
    } catch (err: any) {
      toast.error(err.response?.data?.message ?? 'Update failed')
    } finally {
      setIsSaving(false)
    }
  }

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault()
    if (passwords.password !== passwords.password_confirmation) {
      toast.error('Passwords do not match')
      return
    }
    setIsSaving(true)
    try {
      await api.put('/user/password', passwords)
      toast.success('Password changed!')
      setPasswords({ current_password: '', password: '', password_confirmation: '' })
    } catch (err: any) {
      toast.error(err.response?.data?.message ?? 'Password change failed')
    } finally {
      setIsSaving(false)
    }
  }

  const handleLogoutAll = async () => {
    if (!confirm('This will log you out of all devices. Continue?')) return
    try {
      await authApi.logoutAll()
      clearAuth()
      toast.success('Logged out from all devices')
    } catch {
      toast.error('Failed to logout')
    }
  }

  const tabs: { id: Tab; label: string; icon: React.ElementType }[] = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'security', label: 'Security', icon: Lock },
    { id: 'notifications', label: 'Notifications', icon: Bell },
  ]

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Settings</h1>
        <p className="text-sm text-gray-500 dark:text-surface-400 mt-0.5">Manage your account preferences</p>
      </div>

      <div className="flex gap-1 border-b border-gray-200 dark:border-surface-700/20">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={clsx(
              'flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-all',
              tab === id
                ? 'border-claude-500 text-claude-400'
                : 'border-transparent text-gray-400 dark:text-surface-500 hover:text-gray-700 dark:hover:text-gray-300'
            )}
          >
            <Icon className="w-4 h-4" />
            {label}
          </button>
        ))}
      </div>

      {tab === 'profile' && (
        <div className="claude-card p-6 space-y-5">
          <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-200">Profile Information</h2>
          <form onSubmit={handleProfileSave} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-surface-400 mb-1.5">Full Name</label>
              <input
                value={profile.name}
                onChange={e => setProfile(p => ({ ...p, name: e.target.value }))}
                className="claude-input"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-surface-400 mb-1.5">Email Address</label>
              <input
                type="email"
                value={profile.email}
                onChange={e => setProfile(p => ({ ...p, email: e.target.value }))}
                className="claude-input"
                required
              />
            </div>
            <div className="flex justify-end">
              <button type="submit" disabled={isSaving} className="claude-btn-primary">
                {isSaving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      {tab === 'security' && (
        <div className="space-y-4">
          <div className="claude-card p-6 space-y-4">
            <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-200 flex items-center gap-2">
              <Lock className="w-4 h-4 text-claude-500 dark:text-claude-400" />
              Change Password
            </h2>
            <form onSubmit={handlePasswordChange} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-surface-400 mb-1.5">Current Password</label>
                <input
                  type="password"
                  value={passwords.current_password}
                  onChange={e => setPasswords(p => ({ ...p, current_password: e.target.value }))}
                  className="claude-input"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-surface-400 mb-1.5">New Password</label>
                <input
                  type="password"
                  value={passwords.password}
                  onChange={e => setPasswords(p => ({ ...p, password: e.target.value }))}
                  className="claude-input"
                  required
                  minLength={12}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-surface-400 mb-1.5">Confirm New Password</label>
                <input
                  type="password"
                  value={passwords.password_confirmation}
                  onChange={e => setPasswords(p => ({ ...p, password_confirmation: e.target.value }))}
                  className="claude-input"
                  required
                />
              </div>
              <div className="flex justify-end pt-1">
                <button type="submit" disabled={isSaving} className="claude-btn-primary">
                  {isSaving ? 'Updating...' : 'Change Password'}
                </button>
              </div>
            </form>
          </div>

          <div className="claude-card p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-200 flex items-center gap-2">
                  <Shield className="w-4 h-4 text-claude-500 dark:text-claude-400" />
                  Two-Factor Authentication
                </h2>
                <p className="text-xs text-gray-500 dark:text-surface-500 mt-1">Add an extra layer of security to your account</p>
              </div>
              <span className={clsx(
                'claude-badge border',
                user?.two_factor_enabled
                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                  : 'bg-gray-100 dark:bg-surface-800/60 text-gray-400 dark:text-surface-500 border-gray-200 dark:border-surface-700/30'
              )}>
                {user?.two_factor_enabled ? 'Enabled' : 'Disabled'}
              </span>
            </div>
            <button className="claude-btn-secondary mt-4 text-sm">
              {user?.two_factor_enabled ? 'Disable 2FA' : 'Enable 2FA'}
            </button>
          </div>

          <div className="claude-card p-6">
            <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-200 flex items-center gap-2 mb-3">
              <LogOut className="w-4 h-4 text-red-400" />
              Active Sessions
            </h2>
            <p className="text-xs text-gray-500 dark:text-surface-500 mb-4">
              Log out of all active sessions across all devices.
            </p>
            <button
              onClick={handleLogoutAll}
              className="px-4 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 rounded-lg text-sm font-medium transition-all"
            >
              Logout All Devices
            </button>
          </div>
        </div>
      )}

      {tab === 'notifications' && (
        <div className="claude-card p-6 space-y-4">
          <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-200 flex items-center gap-2">
            <Bell className="w-4 h-4 text-claude-500 dark:text-claude-400" />
            Notification Preferences
          </h2>
          {[
            { label: 'Security alerts', description: 'Login from new device or suspicious activity' },
            { label: 'Password expiry reminders', description: 'Notify when passwords are about to expire' },
            { label: 'Weak password warnings', description: 'Alert for passwords with low strength' },
            { label: 'Shared password activity', description: 'When someone views a shared password' },
          ].map(({ label, description }) => (
            <label key={label} className="flex items-center justify-between cursor-pointer py-2 border-b border-gray-100 dark:border-surface-800/30 last:border-0">
              <div>
                <p className="text-sm text-gray-700 dark:text-gray-300">{label}</p>
                <p className="text-xs text-gray-400 dark:text-surface-600 mt-0.5">{description}</p>
              </div>
              <input type="checkbox" defaultChecked className="w-4 h-4 accent-claude-500 rounded" />
            </label>
          ))}
          <div className="flex justify-end pt-2">
            <button className="claude-btn-primary">Save Preferences</button>
          </div>
        </div>
      )}
    </div>
  )
}
