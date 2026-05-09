import { useEffect, useState } from 'react'
import { passwordApi } from '@/api'
import { Trash2, RotateCcw, AlertTriangle } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import toast from 'react-hot-toast'

export default function TrashPage() {
  const [entries, setEntries] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)

  const fetchTrash = async () => {
    try {
      const res = await passwordApi.trash()
      setEntries(res.data.data)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => { fetchTrash() }, [])

  const handleRestore = async (id: number) => {
    try {
      await passwordApi.restore(id)
      setEntries(prev => prev.filter(e => e.id !== id))
      toast.success('Entry restored')
    } catch {
      toast.error('Restore failed')
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-gray-100">Trash</h1>
        <p className="text-sm text-surface-400 mt-0.5">Deleted passwords — restore or they will be permanently removed</p>
      </div>

      {entries.length > 0 && (
        <div className="flex items-center gap-2 p-3 bg-amber-500/8 border border-amber-500/15 rounded-lg">
          <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0" />
          <p className="text-xs text-amber-300/80">
            Entries in trash may be permanently deleted after 30 days.
          </p>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-16 bg-gray-100 dark:bg-surface-900/60 rounded-xl border border-gray-200 dark:border-surface-700/20 animate-pulse" />
          ))}
        </div>
      ) : entries.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24">
          <Trash2 className="w-10 h-10 text-gray-300 dark:text-surface-700 mb-3" />
          <p className="text-sm text-gray-500 dark:text-surface-500">Trash is empty</p>
        </div>
      ) : (
        <div className="claude-card overflow-hidden divide-y divide-surface-800/30">
          {entries.map(entry => (
            <div key={entry.id} className="flex items-center gap-4 px-4 py-3.5 hover:bg-surface-800/20 transition-colors">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-300">{entry.title}</p>
                <p className="text-xs text-surface-600 mt-0.5">
                  {entry.username && <span className="mr-3">{entry.username}</span>}
                  Deleted {formatDistanceToNow(new Date(entry.deleted_at), { addSuffix: true })}
                </p>
              </div>
              <button
                onClick={() => handleRestore(entry.id)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-claude-500/10 hover:bg-claude-500/20 text-claude-400 border border-claude-500/20 rounded-lg text-xs font-medium transition-all"
              >
                <RotateCcw className="w-3 h-3" />
                Restore
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
