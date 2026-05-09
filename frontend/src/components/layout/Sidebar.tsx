import { NavLink, useNavigate } from 'react-router-dom'
import {
  Shield, LayoutDashboard, Key, Wand2, Activity,
  Settings, Trash2, LogOut, ChevronRight, Star,
  Tag, Folder, Lock
} from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { useVaultStore } from '@/store/vaultStore'
import { authApi } from '@/api'
import toast from 'react-hot-toast'
import clsx from 'clsx'
import { useEffect } from 'react'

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
      toast.success('Logged out successfully')
    }
  }

  return (
    <aside className="w-64 flex-shrink-0 h-full bg-secondary border-r border-subtle flex flex-col">
      <div className="flex items-center gap-3 px-5 py-5 border-b border-subtle">
        <div className="w-8 h-8 bg-claude-600 rounded-lg flex items-center justify-center">
          <Lock className="w-4 h-4 text-white" />
        </div>
        <span className="font-bold text-lg tracking-tight text-primary">VaultLock</span>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) => clsx(
              'flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-150',
              isActive
                ? 'bg-claude-500/15 text-claude-500 dark:text-claude-400 border border-claude-500/20'
                : 'text-tertiary hover:text-primary hover:bg-hover'
            )}
          >
            <Icon className="w-4 h-4 flex-shrink-0" />
            {label}
          </NavLink>
        ))}

        <div className="pt-4 pb-2">
          <p className="px-3 text-xs font-semibold text-muted uppercase tracking-wider">Filters</p>
        </div>

        <button
          onClick={() => { setShowFavorites(!showFavorites); navigate('/vault') }}
          className={clsx(
            'w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-150',
            showFavorites ? 'bg-amber-500/10 text-amber-500 dark:text-amber-400' : 'text-tertiary hover:text-primary hover:bg-hover'
          )}
        >
          <Star className="w-4 h-4 flex-shrink-0" />
          Favorites
        </button>

        {vaults.length > 0 && (
          <>
            <div className="pt-3 pb-1">
              <p className="px-3 text-xs font-semibold text-muted uppercase tracking-wider">Vaults</p>
            </div>
            {vaults.map(vault => (
              <button
                key={vault.id}
                onClick={() => { setSelectedVault(selectedVaultId === vault.id ? null : vault.id); navigate('/vault') }}
                className={clsx(
                  'w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all duration-150',
                  selectedVaultId === vault.id ? 'bg-tertiary text-primary' : 'text-tertiary hover:text-primary hover:bg-hover'
                )}
              >
                <span
                  className="w-3 h-3 rounded-full flex-shrink-0"
                  style={{ backgroundColor: vault.color }}
                />
                <span className="flex-1 text-left truncate">{vault.name}</span>
                {vault.password_entries_count !== undefined && (
                  <span className="text-xs text-muted">{vault.password_entries_count}</span>
                )}
              </button>
            ))}
          </>
        )}

        {tags.length > 0 && (
          <>
            <div className="pt-3 pb-1">
              <p className="px-3 text-xs font-semibold text-muted uppercase tracking-wider">Tags</p>
            </div>
            {tags.slice(0, 8).map(tag => (
              <button
                key={tag.id}
                className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-tertiary hover:text-primary hover:bg-hover transition-all duration-150"
              >
                <span
                  className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                  style={{ backgroundColor: tag.color }}
                />
                {tag.name}
              </button>
            ))}
          </>
        )}
      </nav>

      <div className="px-3 py-3 border-t border-subtle">
        <div className="flex items-center gap-3 px-2 py-2">
          <div className="w-8 h-8 bg-claude-700 rounded-full flex items-center justify-center flex-shrink-0">
            <span className="text-xs font-semibold text-white">
              {user?.name?.[0]?.toUpperCase() ?? 'U'}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-primary truncate">{user?.name}</p>
            <p className="text-xs text-muted truncate">{user?.email}</p>
          </div>
          <button
            onClick={handleLogout}
            className="p-1.5 text-muted hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-all"
            title="Logout"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  )
}
