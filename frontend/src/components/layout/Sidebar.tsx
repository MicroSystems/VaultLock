import { NavLink, useNavigate } from 'react-router-dom'
import {
  Shield, LayoutDashboard, Key, Wand2, Activity,
  Settings, Trash2, LogOut, Star, Lock, Plus, X
} from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { useVaultStore } from '@/store/vaultStore'
import { authApi } from '@/api'
import ConfirmModal from '@/components/ui/ConfirmModal'
import toast from 'react-hot-toast'
import clsx from 'clsx'
import { useEffect, useState } from 'react'

const VAULT_COLORS = [
  '#da7756', '#3b82f6', '#10b981', '#f59e0b', '#ef4444',
  '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16', '#f97316',
]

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
  const {
    vaults, tags, fetchVaults, fetchTags, setSelectedVault,
    setShowFavorites, selectedVaultId, showFavorites,
    createVault, deleteVault, setSelectedCategory
  } = useVaultStore()
  const navigate = useNavigate()
  const [showCreate, setShowCreate] = useState(false)
  const [newVault, setNewVault] = useState({ name: '', description: '', color: VAULT_COLORS[0] })
  const [deleteConfirm, setDeleteConfirm] = useState<{ open: boolean; id: number | null; name: string }>({ open: false, id: null, name: '' })

  useEffect(() => {
    fetchVaults()
    fetchTags()
  }, [])

  const handleAllPasswords = () => {
    setSelectedVault(null)
    setShowFavorites(false)
    setSelectedCategory(null)
    navigate('/vault')
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newVault.name.trim()) {
      toast.error('Vault name is required')
      return
    }
    try {
      const vault = await createVault({
        name: newVault.name.trim(),
        description: newVault.description.trim() || undefined,
        color: newVault.color,
      })
      setSelectedVault(vault.id)
      navigate('/vault')
      setShowCreate(false)
      setNewVault({ name: '', description: '', color: VAULT_COLORS[0] })
      toast.success('Vault created!')
    } catch {
      toast.error('Failed to create vault')
    }
  }

  const handleDelete = async () => {
    if (!deleteConfirm.id) return
    try {
      await deleteVault(deleteConfirm.id)
      if (selectedVaultId === deleteConfirm.id) setSelectedVault(null)
      toast.success('Vault deleted')
      setDeleteConfirm({ open: false, id: null, name: '' })
    } catch {
      toast.error('Failed to delete vault')
    }
  }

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
        <button
          onClick={handleAllPasswords}
          className={clsx(
            'w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-150',
            'text-tertiary hover:text-primary hover:bg-hover'
          )}
        >
          <Key className="w-4 h-4 flex-shrink-0" />
          All Passwords
        </button>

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

        <div className="pt-3 pb-1 flex items-center justify-between px-3">
          <p className="text-xs font-semibold text-muted uppercase tracking-wider">Vaults</p>
          <button
            onClick={() => setShowCreate(true)}
            className="p-1 text-muted hover:text-primary hover:bg-hover rounded transition-all"
            title="Create vault"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        {vaults.map(vault => (
          <div key={vault.id} className="group relative flex items-center">
            <button
              onClick={() => { setSelectedVault(selectedVaultId === vault.id ? null : vault.id); navigate('/vault') }}
              className={clsx(
                'flex-1 flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all duration-150',
                selectedVaultId === vault.id ? 'bg-tertiary text-primary' : 'text-tertiary hover:text-primary hover:bg-hover'
              )}
            >
              <span
                className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 text-[10px] font-bold text-white"
                style={{ backgroundColor: vault.color }}
              >
                {vault.password_entries_count ?? ''}
              </span>
              <span className="flex-1 text-left truncate">{vault.name}</span>
            </button>
            <button
              onClick={() => setDeleteConfirm({ open: true, id: vault.id, name: vault.name })}
              className="absolute right-2 p-1 text-muted opacity-0 group-hover:opacity-100 hover:text-red-400 hover:bg-red-500/10 rounded transition-all"
              title="Delete vault"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        ))}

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

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setShowCreate(false)}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-fade-in" />
          <div
            className="relative w-full max-w-sm bg-elevated border border-subtle rounded-2xl shadow-2xl animate-slide-up p-5"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-primary">Create Vault</h3>
              <button
                onClick={() => setShowCreate(false)}
                className="p-1 text-muted hover:text-primary hover:bg-hover rounded transition-all"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-secondary mb-1">Name</label>
                <input
                  value={newVault.name}
                  onChange={e => setNewVault(p => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. Personal, Work..."
                  className="claude-input"
                  autoFocus
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-secondary mb-1">Description (optional)</label>
                <input
                  value={newVault.description}
                  onChange={e => setNewVault(p => ({ ...p, description: e.target.value }))}
                  placeholder="What's this vault for?"
                  className="claude-input"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-secondary mb-1.5">Color</label>
                <div className="flex gap-2 flex-wrap">
                  {VAULT_COLORS.map(c => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setNewVault(p => ({ ...p, color: c }))}
                      className={clsx(
                        'w-7 h-7 rounded-full transition-all',
                        newVault.color === c && 'ring-2 ring-offset-2 ring-offset-elevated ring-claude-500 scale-110'
                      )}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button type="button" onClick={() => setShowCreate(false)} className="claude-btn-secondary text-xs">
                  Cancel
                </button>
                <button type="submit" className="claude-btn-primary text-xs">
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={deleteConfirm.open}
        title="Delete Vault"
        message={`Are you sure you want to delete "${deleteConfirm.name}"? All passwords in this vault will be permanently deleted.`}
        confirmText="Delete"
        variant="danger"
        onConfirm={handleDelete}
        onCancel={() => setDeleteConfirm({ open: false, id: null, name: '' })}
      />
    </aside>
  )
}
