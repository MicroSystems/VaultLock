import { Search, Plus, Bell, Sun, Moon } from 'lucide-react'
import { useVaultStore } from '@/store/vaultStore'
import { useTheme } from '@/store/ThemeContext'
import { useState, useCallback } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import AddPasswordModal from '@/components/vault/AddPasswordModal'

export default function TopBar() {
  const { setSearch } = useVaultStore()
  const { theme, toggleTheme } = useTheme()
  const [showAddModal, setShowAddModal] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()

  const handleSearch = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value)
    if (location.pathname !== '/vault') {
      navigate('/vault')
    }
  }, [setSearch, navigate, location.pathname])

  return (
    <>
      <header className="flex items-center gap-4 px-5 lg:px-6 py-3 border-b border-gray-200/80 dark:border-surface-700/20 bg-white/60 dark:bg-surface-950/60 backdrop-blur-xl">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-surface-500" />
          <input
            type="search"
            placeholder="Search passwords..."
            onChange={handleSearch}
            className="w-full pl-9 pr-4 py-2 bg-gray-100/80 dark:bg-surface-800/40 border border-gray-200 dark:border-surface-700/30 rounded-lg text-sm
                       text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-surface-500
                       focus:outline-none focus:ring-2 focus:ring-claude-500/20 focus:border-claude-500/30
                       transition-all duration-200"
          />
          <kbd className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400 dark:text-surface-600 font-mono hidden sm:block">
            ⌘K
          </kbd>
        </div>

        <div className="flex items-center gap-2 ml-auto">
          <button
            onClick={toggleTheme}
            className="p-2 text-gray-400 dark:text-surface-500 hover:text-gray-700 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-surface-800/50 rounded-lg transition-all"
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <button className="p-2 text-gray-400 dark:text-surface-500 hover:text-gray-700 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-surface-800/50 rounded-lg transition-all">
            <Bell className="w-4 h-4" />
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 px-3.5 py-2 bg-claude-600 hover:bg-claude-500 text-white rounded-lg text-sm font-medium transition-all duration-150 active:scale-[0.98]"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Add Password</span>
          </button>
        </div>
      </header>

      {showAddModal && <AddPasswordModal onClose={() => setShowAddModal(false)} />}
    </>
  )
}
