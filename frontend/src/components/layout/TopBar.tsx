import { Search, Plus, Bell } from 'lucide-react'
import { useVaultStore } from '@/store/vaultStore'
import { useState, useCallback } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import AddPasswordModal from '@/components/vault/AddPasswordModal'

export default function TopBar() {
  const { setSearch } = useVaultStore()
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
      <header className="flex items-center gap-4 px-6 py-3.5 border-b border-gray-800/60 bg-gray-950/80 backdrop-blur-sm">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
          <input
            type="search"
            placeholder="Search passwords..."
            onChange={handleSearch}
            className="w-full pl-9 pr-4 py-2 bg-gray-800/60 border border-gray-700/60 rounded-lg text-sm
                       text-gray-100 placeholder-gray-500
                       focus:outline-none focus:ring-2 focus:ring-vault-500/40 focus:border-vault-500/40
                       transition-all duration-200"
          />
          <kbd className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-600 font-mono hidden sm:block">⌘K</kbd>
        </div>

        <div className="flex items-center gap-2 ml-auto">
          <button className="p-2 text-gray-500 hover:text-gray-300 hover:bg-gray-800 rounded-lg transition-all">
            <Bell className="w-4.5 h-4.5" />
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 px-3.5 py-2 bg-vault-600 hover:bg-vault-500 text-white rounded-lg text-sm font-medium transition-all duration-200"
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
