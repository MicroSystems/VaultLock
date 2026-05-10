import { useState } from 'react'
import { Star, Edit2, Trash2 } from 'lucide-react'
import { useVaultStore, type PasswordEntry } from '@/store/vaultStore'
import AddPasswordModal from './AddPasswordModal'
import ConfirmModal from '@/components/ui/ConfirmModal'
import toast from 'react-hot-toast'
import clsx from 'clsx'

interface Props {
  entry: PasswordEntry
}

export default function PasswordCard({ entry }: Props) {
  const { toggleFavorite, deleteEntry } = useVaultStore()
  const [showEdit, setShowEdit] = useState(false)
  const [viewMode, setViewMode] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  const handleDelete = async () => {
    setIsDeleting(true)
    try {
      await deleteEntry(entry.id)
      toast.success('Moved to trash')
      setShowDeleteConfirm(false)
    } catch {
      toast.error('Failed to delete')
    } finally {
      setIsDeleting(false)
    }
  }

  const handleFavorite = async () => {
    try {
      await toggleFavorite(entry.id)
    } catch {}
  }

  const getFaviconUrl = (url: string) => {
    try {
      const domain = new URL(url).hostname
      // Primary: Google's favicon service
      return `https://www.google.com/s2/favicons?domain=${domain}&sz=32`
    } catch {
      return null
    }
  }

  const getFaviconFallback = (url: string) => {
    try {
      const domain = new URL(url).hostname
      return `https://icons.duckduckgo.com/ip3/${domain}.ico`
    } catch {
      return null
    }
  }

  const favicon = entry.url ? getFaviconUrl(entry.url) : null
  const initial = entry.title ? entry.title.charAt(0).toUpperCase() : '?'

  const handleFaviconError = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget
    if (img.dataset.triedFallback) {
      img.style.display = 'none'
      return
    }
    img.dataset.triedFallback = 'true'
    const fallbackUrl = entry.url ? getFaviconFallback(entry.url) : null
    if (fallbackUrl) {
      img.src = fallbackUrl
    } else {
      img.style.display = 'none'
    }
  }

  return (
    <>
      <div className={clsx(
        'group claude-card-hover p-3 flex items-center gap-3',
        entry.is_expired && 'border-red-500/25'
      )}>
        <div className="w-8 h-8 rounded-lg bg-tertiary flex items-center justify-center flex-shrink-0 text-sm font-medium text-primary overflow-hidden">
          {favicon
            ? <img
                src={favicon}
                alt=""
                className="w-5 h-5"
                onError={handleFaviconError}
              />
            : initial
          }
        </div>

        <div className="flex-1 min-w-0 flex items-center gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <h3
                onClick={() => { setViewMode(true); setShowEdit(true); }}
                className="font-medium text-sm text-claude-600 dark:text-claude-500 truncate cursor-pointer hover:text-claude-500 dark:hover:text-claude-400 transition-colors"
              >
                {entry.title}
              </h3>
              {entry.is_expired && (
                <span className="claude-badge bg-red-500/10 text-red-400 border border-red-500/20 text-xs">
                  Expired
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {entry.username && (
                <p className="text-xs text-tertiary truncate">{entry.username}</p>
              )}
              {entry.vault && (
                <p className="text-xs text-muted flex items-center gap-1">
                  <span
                    className="w-2 h-2 rounded-full flex-shrink-0"
                    style={{ backgroundColor: entry.vault.color }}
                  />
                  {entry.vault.name}
                </p>
              )}
            </div>
          </div>

          {entry.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 flex-shrink-0">
              {entry.tags.map(tag => (
                <span
                  key={tag.id}
                  className="text-xs px-1.5 py-0.5 rounded-md"
                  style={{ backgroundColor: tag.color + '22', color: tag.color }}
                >
                  {tag.name}
                </span>
              ))}
            </div>
          )}

          <div className="flex items-center gap-1 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              onClick={handleFavorite}
              className={clsx(
                'p-1.5 rounded-lg transition-all',
                entry.is_favorite
                  ? 'text-amber-400 hover:bg-amber-500/10'
                  : 'text-muted hover:text-amber-400 hover:bg-hover'
              )}
              title={entry.is_favorite ? 'Unfavorite' : 'Favorite'}
            >
              <Star className={clsx('w-4 h-4', entry.is_favorite && 'fill-amber-400')} />
            </button>
            <button
              onClick={() => setShowEdit(true)}
              className="p-1.5 text-muted hover:text-primary hover:bg-hover rounded-lg transition-all"
              title="Edit"
            >
              <Edit2 className="w-4 h-4" />
            </button>
            <button
              onClick={() => setShowDeleteConfirm(true)}
              className="p-1.5 text-muted hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all"
              title="Delete"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {showEdit && (
        <AddPasswordModal
          editEntry={entry}
          viewMode={viewMode}
          onClose={() => { setShowEdit(false); setViewMode(false); }}
        />
      )}

      <ConfirmModal
        open={showDeleteConfirm}
        title="Delete Password"
        message={`Are you sure you want to delete "${entry.title}"? It will be moved to trash.`}
        confirmText="Delete"
        variant="danger"
        onConfirm={handleDelete}
        onCancel={() => setShowDeleteConfirm(false)}
        isLoading={isDeleting}
      />
    </>
  )
}
