import { useState } from 'react'
import { useVaultStore } from '@/store/vaultStore'
import { X } from 'lucide-react'
import toast from 'react-hot-toast'

const PRESET_COLORS = [
  '#6366f1', '#8b5cf6', '#ec4899', '#ef4444',
  '#f97316', '#eab308', '#22c55e', '#14b8a6',
  '#06b6d4', '#3b82f6',
]

interface Props {
  onClose: () => void
}

export default function CreateVaultModal({ onClose }: Props) {
  const { createVault, setSelectedVault } = useVaultStore()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [color, setColor] = useState(PRESET_COLORS[0])
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    setIsLoading(true)
    try {
      const vault = await createVault({ name: name.trim(), description: description.trim() || undefined, color })
      setSelectedVault(vault.id)
      toast.success('Vault created')
      onClose()
    } catch (err: any) {
      toast.error(err.response?.data?.message ?? 'Failed to create vault')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-fade-in" />
      <div
        className="relative w-full max-w-sm bg-white dark:bg-surface-900 border border-gray-200 dark:border-surface-700/30 rounded-2xl shadow-2xl animate-slide-up"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-surface-700/20">
          <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">New Vault</h2>
          <button
            onClick={onClose}
            className="p-1.5 text-gray-400 dark:text-surface-500 hover:text-gray-700 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-surface-800/50 rounded-lg transition-all"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-gray-500 dark:text-surface-400 mb-1.5">Name</label>
            <input
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="e.g. Work, Personal, Client A"
              className="claude-input"
              required
              autoFocus
              maxLength={100}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-500 dark:text-surface-400 mb-1.5">Description (optional)</label>
            <textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="What is this vault for?"
              className="claude-input resize-none"
              rows={2}
              maxLength={500}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-500 dark:text-surface-400 mb-2">Color</label>
            <div className="flex gap-2 flex-wrap">
              {PRESET_COLORS.map(c => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className="w-7 h-7 rounded-lg transition-all duration-150"
                  style={{ backgroundColor: c }}
                  title={c}
                >
                  {color === c && (
                    <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="w-full h-full p-1">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={onClose} className="claude-btn-secondary">Cancel</button>
            <button type="submit" disabled={isLoading || !name.trim()} className="claude-btn-primary">
              {isLoading ? 'Creating...' : 'Create Vault'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
