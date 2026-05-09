import { useState } from 'react'
import { Copy, Eye, EyeOff, Star, Edit2, Trash2, Globe, ExternalLink } from 'lucide-react'
import { useVaultStore, type PasswordEntry } from '@/store/vaultStore'
import { passwordApi } from '@/api'
import PasswordStrengthMeter from '@/components/ui/PasswordStrengthMeter'
import AddPasswordModal from './AddPasswordModal'
import toast from 'react-hot-toast'
import clsx from 'clsx'

const CATEGORY_ICONS: Record<string, string> = {
  login: '\u{1F511}',
  card: '\u{1F4B3}',
  identity: '\u{1FA94}',
  secure_note: '\u{1F4DD}',
  api_key: '\u{1F510}',
  ssh_key: '\u{2699}\u{FE0F}',
  other: '\u{1F4E6}',
}

interface Props {
  entry: PasswordEntry
}

export default function PasswordCard({ entry }: Props) {
  const { toggleFavorite, deleteEntry } = useVaultStore()
  const [showEdit, setShowEdit] = useState(false)
  const [isRevealing, setIsRevealing] = useState(false)
  const [revealedPassword, setRevealedPassword] = useState<string | null>(null)
  const [showRevealed, setShowRevealed] = useState(false)

  const handleCopyUsername = () => {
    if (!entry.username) return
    navigator.clipboard.writeText(entry.username)
    toast.success('Username copied!')
  }

  const handleRevealAndCopy = async (copy = true) => {
    if (revealedPassword) {
      if (copy) {
        navigator.clipboard.writeText(revealedPassword)
        toast.success('Password copied!')
      }
      setShowRevealed(!showRevealed)
      return
    }

    setIsRevealing(true)
    try {
      const res = await passwordApi.reveal(entry.id)
      setRevealedPassword(res.data.password)
      if (copy) {
        navigator.clipboard.writeText(res.data.password)
        toast.success('Password copied!')
      } else {
        setShowRevealed(true)
      }
    } catch {
      toast.error('Failed to retrieve password')
    } finally {
      setIsRevealing(false)
    }
  }

  const handleDelete = async () => {
    if (!confirm(`Delete "${entry.title}"?`)) return
    try {
      await deleteEntry(entry.id)
      toast.success('Moved to trash')
    } catch {
      toast.error('Failed to delete')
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
      return `https://www.google.com/s2/favicons?domain=${domain}&sz=32`
    } catch {
      return null
    }
  }

  const favicon = entry.url ? getFaviconUrl(entry.url) : null

  return (
    <>
      <div className={clsx(
        'claude-card p-4',
        entry.is_expired && 'border-red-500/25'
      )}>
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-gray-100 dark:bg-surface-800/60 flex items-center justify-center flex-shrink-0 text-base border border-gray-200 dark:border-surface-700/20">
            {favicon
              ? <img src={favicon} alt="" className="w-5 h-5 rounded" onError={e => { (e.target as HTMLImageElement).style.display = 'none' }} />
              : CATEGORY_ICONS[entry.category] || '\u{1F511}'
            }
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="font-medium text-sm text-gray-100 truncate">{entry.title}</h3>
              {entry.is_expired && (
                <span className="claude-badge bg-red-500/10 text-red-400 border border-red-500/20">
                  Expired
                </span>
              )}
            </div>

            {entry.username && (
              <button
                onClick={handleCopyUsername}
                className="text-xs text-surface-500 hover:text-gray-300 transition-colors truncate max-w-full block mt-0.5"
                title="Click to copy"
              >
                {entry.username}
              </button>
            )}

            {entry.url && (
              <a
                href={entry.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 text-xs text-claude-400 hover:text-claude-300 mt-0.5 truncate"
              >
                <Globe className="w-3 h-3 flex-shrink-0" />
                <span className="truncate">{new URL(entry.url).hostname}</span>
                <ExternalLink className="w-2.5 h-2.5 flex-shrink-0" />
              </a>
            )}

            <div className="mt-2">
              <PasswordStrengthMeter strength={entry.password_strength} showLabel={false} size="sm" />
            </div>

            {entry.tags.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-2">
                {entry.tags.map(tag => (
                  <span
                    key={tag.id}
                    className="text-xs px-1.5 py-0.5 rounded-md"
                    style={{ backgroundColor: tag.color + '18', color: tag.color }}
                  >
                    {tag.name}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-col items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              onClick={handleFavorite}
              className={clsx(
                'p-1.5 rounded-lg transition-all',
                entry.is_favorite
                  ? 'text-amber-400 hover:bg-amber-500/10'
                  : 'text-gray-400 dark:text-surface-600 hover:text-amber-400 hover:bg-gray-100 dark:hover:bg-surface-800/50'
              )}
              title={entry.is_favorite ? 'Unfavorite' : 'Favorite'}
            >
              <Star className={clsx('w-3.5 h-3.5', entry.is_favorite && 'fill-amber-400')} />
            </button>
            <button
              onClick={() => setShowEdit(true)}
              className="p-1.5 text-gray-400 dark:text-surface-600 hover:text-gray-700 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-surface-800/50 rounded-lg transition-all"
              title="Edit"
            >
              <Edit2 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={handleDelete}
              className="p-1.5 text-gray-400 dark:text-surface-600 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all"
              title="Delete"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="flex gap-2 mt-3 pt-3 border-t border-gray-200 dark:border-surface-800/30">
          <button
            onClick={() => handleRevealAndCopy(true)}
            disabled={isRevealing}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 dark:bg-surface-800/40 hover:bg-gray-200 dark:hover:bg-surface-700/40 text-gray-500 dark:text-surface-400 hover:text-gray-700 dark:hover:text-gray-200 rounded-lg text-xs transition-all"
          >
            <Copy className="w-3 h-3" />
            {isRevealing ? 'Loading...' : 'Copy Password'}
          </button>
          <button
            onClick={() => handleRevealAndCopy(false)}
            disabled={isRevealing}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 dark:bg-surface-800/40 hover:bg-gray-200 dark:hover:bg-surface-700/40 text-gray-500 dark:text-surface-400 hover:text-gray-700 dark:hover:text-gray-200 rounded-lg text-xs transition-all"
          >
            {showRevealed ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
            {showRevealed ? 'Hide' : 'Reveal'}
          </button>
        </div>

        {showRevealed && revealedPassword && (
          <div className="mt-2 px-3 py-2 bg-gray-50 dark:bg-surface-950/80 rounded-lg border border-gray-200 dark:border-surface-700/20">
            <p className="font-mono text-sm text-claude-600 dark:text-claude-300 break-all select-all">{revealedPassword}</p>
          </div>
        )}
      </div>

      {showEdit && (
        <AddPasswordModal
          editEntry={entry}
          onClose={() => setShowEdit(false)}
        />
      )}
    </>
  )
}
