import { NavLink, useNavigate } from 'react-router-dom'
import {
  Shield, LayoutDashboard, Key, Wand2, Activity,
  Settings, Trash2, LogOut, Star, Plus,
} from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { useVaultStore } from '@/store/vaultStore'
import { authApi } from '@/api'
import toast from 'react-hot-toast'
import clsx from 'clsx'
import { useEffect, useState } from 'react'
import CreateVaultModal from '@/components/vault/CreateVaultModal'

const navItems = [
  { to: '/vault', icon: Key, label: 'All Passwords' },
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/generator', icon: Wand2, label: 'Generator' },
  { to: '/security', icon: Activity, label: 'Security' },
  { to: '/settings', icon: Settings, label: 'Settings' },
  { to: '/trash', icon: Trash2, label: 'Trash' },
]

export default function Sidebar() {
  const { user, clearAuth } = useAuthStore()
  const { vaults, tags, fetchVaults, fetchTags, setSelectedVault, setShowFavorites, selectedVaultId, showFavorites } = useVaultStore()
  const navigate = useNavigate()
  const [showCreateVault, setShowCreateVault] = useState(false)

  useEffect(() => {
    fetchVaults()
    fetchTags()
  }, [])

  const handleLogout = async () => {
    try {
      await authApi.logout()
    } finally {
      clearAuth()
      navigate('/login')
      toast.success('Logged out')
    }
  }

  return (
    <><aside className="w-64 flex-shrink-0 h-full bg-white dark:bg-surface-900/80 border-r border-gray-200 dark:border-surface-700/20 flex flex-col">
      <div className="flex items-center gap-3 px-5 py-5 border-b border-gray-200 dark:border-surface-700/20">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-gradient-to-br from-claude-500 to-claude-700">
          <Shield className="w-4.5 h-4.5 text-white" />
        </div>
        <span className="font-semibold text-base tracking-tight text-gray-900 dark:text-gray-100">VaultLock</span>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) => clsx(
              'flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-150',
              isActive
                ? 'bg-claude-500/10 text-claude-700 dark:text-claude-300 border border-claude-500/20'
                : 'text-gray-400 dark:text-surface-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-surface-800/50'
            )}
          >
            <Icon className="w-4 h-4 flex-shrink-0" />
            {label}
          </NavLink>
        ))}

        <div className="pt-5 pb-2">
          <p className="px-3 text-xs font-medium text-gray-400 dark:text-surface-500 uppercase tracking-wider">Filters</p>
        </div>

        <button
          onClick={() => { setShowFavorites(!showFavorites); navigate('/vault') }}
          className={clsx(
            'w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-150',
            showFavorites ? 'bg-amber-500/10 text-amber-500 dark:text-amber-400' : 'text-gray-400 dark:text-surface-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-surface-800/50'
          )}
        >
          <Star className="w-4 h-4 flex-shrink-0" />
          Favorites
        </button>

        {vaults.length > 0 && (
          <>
            <div className="pt-5 pb-1 flex items-center justify-between px-3">
              <p className="text-xs font-medium text-gray-400 dark:text-surface-500 uppercase tracking-wider">Vaults</p>
              <button
                onClick={() => setShowCreateVault(true)}
                className="p-0.5 text-gray-400 dark:text-surface-500 hover:text-gray-700 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-surface-800/50 rounded transition-all"
                title="Create vault"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
            {vaults.map(vault => (
              <button
                key={vault.id}
                onClick={() => { setSelectedVault(selectedVaultId === vault.id ? null : vault.id); navigate('/vault') }}
                className={clsx(
                  'w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all duration-150',
                  selectedVaultId === vault.id ? 'bg-gray-100 dark:bg-surface-800/60 text-gray-900 dark:text-gray-200' : 'text-gray-400 dark:text-surface-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-surface-800/50'
                )}
              >
                <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: vault.color }} />
                <span className="flex-1 text-left truncate">{vault.name}</span>
                {vault.password_entries_count !== undefined && (
                  <span className="text-xs text-gray-400 dark:text-surface-500">{vault.password_entries_count}</span>
                )}
              </button>
            ))}
          </>
        )}

        {tags.length > 0 && (
          <>
            <div className="pt-5 pb-1">
              <p className="px-3 text-xs font-medium text-gray-400 dark:text-surface-500 uppercase tracking-wider">Tags</p>
            </div>
            {tags.slice(0, 8).map(tag => (
              <button
                key={tag.id}
                className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-gray-400 dark:text-surface-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-surface-800/50 transition-all duration-150"
              >
                <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: tag.color }} />
                {tag.name}
              </button>
            ))}
          </>
        )}
      </nav>

      <div className="px-3 py-3 border-t border-gray-200 dark:border-surface-700/20">
        <div className="flex items-center gap-3 px-2 py-2">
          <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 bg-gradient-to-br from-claude-500 to-claude-700">
            <span className="text-xs font-semibold text-white">
              {user?.name?.[0]?.toUpperCase() ?? 'U'}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-900 dark:text-gray-200 truncate">{user?.name}</p>
            <p className="text-xs text-gray-400 dark:text-surface-500 truncate">{user?.email}</p>
          </div>
          <button
            onClick={handleLogout}
            className="p-1.5 text-gray-400 dark:text-surface-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all"
            title="Logout"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>

      {showCreateVault && <CreateVaultModal onClose={() => setShowCreateVault(false)} />}
    </>
  )
}
