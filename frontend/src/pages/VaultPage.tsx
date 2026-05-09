import { useEffect, useState } from 'react'
import { useVaultStore } from '@/store/vaultStore'
import PasswordCard from '@/components/vault/PasswordCard'
import AddPasswordModal from '@/components/vault/AddPasswordModal'
import { Key, Plus, Filter, Upload, Download } from 'lucide-react'
import { passwordApi } from '@/api'
import toast from 'react-hot-toast'
import clsx from 'clsx'

const CATEGORIES = [
  { value: '', label: 'All' },
  { value: 'login', label: 'Logins' },
  { value: 'card', label: 'Cards' },
  { value: 'identity', label: 'Identities' },
  { value: 'secure_note', label: 'Notes' },
  { value: 'api_key', label: 'API Keys' },
  { value: 'ssh_key', label: 'SSH Keys' },
  { value: 'other', label: 'Other' },
]

export default function VaultPage() {
  const {
    entries, isLoading, fetchEntries, selectedCategory,
    setSelectedCategory, totalEntries, showFavorites
  } = useVaultStore()
  const [showAdd, setShowAdd] = useState(false)
  const [isImporting, setIsImporting] = useState(false)
  const [sortBy, setSortBy] = useState('updated_at')

  useEffect(() => {
    fetchEntries({ sort_by: sortBy })
  }, [sortBy])

  const handleExport = async () => {
    try {
      const res = await passwordApi.export()
      const url = URL.createObjectURL(new Blob([res.data]))
      const a = document.createElement('a')
      a.href = url
      a.download = `vaultlock-export-${new Date().toISOString().slice(0, 10)}.csv`
      a.click()
      URL.revokeObjectURL(url)
      toast.success('Export downloaded')
    } catch {
      toast.error('Export failed')
    }
  }

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setIsImporting(true)
    try {
      const fd = new FormData()
      fd.append('file', file)
      const res = await passwordApi.importCsv(fd)
      toast.success(res.data.message)
      fetchEntries()
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Import failed')
    } finally {
      setIsImporting(false)
      e.target.value = ''
    }
  }

  const isEmpty = !isLoading && entries.length === 0

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-100">
            {showFavorites ? 'Favorites' : 'All Passwords'}
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {totalEntries} {totalEntries === 1 ? 'entry' : 'entries'}
          </p>
        </div>

        <div className="flex items-center gap-2 sm:ml-auto">
          {/* Import */}
          <label className="btn-secondary cursor-pointer flex items-center gap-2">
            <Upload className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{isImporting ? 'Importing...' : 'Import'}</span>
            <input type="file" accept=".csv" className="hidden" onChange={handleImport} disabled={isImporting} />
          </label>

          {/* Export */}
          <button onClick={handleExport} className="btn-secondary flex items-center gap-2">
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Export</span>
          </button>

          {/* Add */}
          <button onClick={() => setShowAdd(true)} className="btn-primary flex items-center gap-2">
            <Plus className="w-4 h-4" />
            Add
          </button>
        </div>
      </div>

      {/* Category Filter + Sort */}
      <div className="flex flex-col sm:flex-row gap-3">
        {/* Category tabs */}
        <div className="flex items-center gap-1 bg-gray-900/60 border border-gray-800/60 rounded-lg p-1 overflow-x-auto">
          {CATEGORIES.map(cat => (
            <button
              key={cat.value}
              onClick={() => setSelectedCategory(cat.value || null)}
              className={clsx(
                'px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-all duration-150',
                selectedCategory === (cat.value || null)
                  ? 'bg-vault-600/20 text-vault-300 border border-vault-600/20'
                  : 'text-gray-500 hover:text-gray-300'
              )}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Sort */}
        <select
          value={sortBy}
          onChange={e => setSortBy(e.target.value)}
          className="input-field sm:w-44 text-xs"
        >
          <option value="updated_at">Last Modified</option>
          <option value="created_at">Date Created</option>
          <option value="title">Title A–Z</option>
          <option value="password_strength">Strength</option>
        </select>
      </div>

      {/* Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="card p-4 animate-pulse">
              <div className="flex gap-3">
                <div className="w-9 h-9 bg-gray-800 rounded-lg" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 bg-gray-800 rounded w-3/4" />
                  <div className="h-2.5 bg-gray-800 rounded w-1/2" />
                  <div className="h-1.5 bg-gray-800 rounded w-full mt-3" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : isEmpty ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="w-16 h-16 bg-gray-900 rounded-2xl flex items-center justify-center mb-4">
            <Key className="w-7 h-7 text-gray-700" />
          </div>
          <h3 className="text-base font-medium text-gray-400">No passwords yet</h3>
          <p className="text-sm text-gray-600 mt-1 max-w-xs">
            Add your first password entry to get started.
          </p>
          <button onClick={() => setShowAdd(true)} className="btn-primary mt-5 flex items-center gap-2">
            <Plus className="w-4 h-4" />
            Add Password
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {entries.map(entry => (
            <PasswordCard key={entry.id} entry={entry} />
          ))}
        </div>
      )}

      {showAdd && <AddPasswordModal onClose={() => setShowAdd(false)} />}
    </div>
  )
}
