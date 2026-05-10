import { AlertTriangle } from 'lucide-react'
import Modal from './Modal'
import clsx from 'clsx'

interface Props {
  open: boolean
  title: string
  message: string
  confirmText?: string
  cancelText?: string
  variant?: 'danger' | 'warning' | 'info'
  onConfirm: () => void
  onCancel: () => void
  isLoading?: boolean
}

export default function ConfirmModal({
  open,
  title,
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  variant = 'danger',
  onConfirm,
  onCancel,
  isLoading = false,
}: Props) {
  const variants = {
    danger: {
      icon: 'text-red-500',
      button: 'bg-red-500 hover:bg-red-600 focus:ring-red-500/50',
      iconBg: 'bg-red-500/10',
    },
    warning: {
      icon: 'text-amber-500',
      button: 'bg-amber-500 hover:bg-amber-600 focus:ring-amber-500/50',
      iconBg: 'bg-amber-500/10',
    },
    info: {
      icon: 'text-blue-500',
      button: 'bg-claude-500 hover:bg-claude-600 focus:ring-claude-500/50',
      iconBg: 'bg-claude-500/10',
    },
  }

  const style = variants[variant]

  return (
    <Modal open={open} onClose={onCancel} size="sm" hideHeader>
      <div className="flex flex-col items-center text-center">
        <div className={clsx('w-14 h-14 rounded-full flex items-center justify-center mb-4', style.iconBg)}>
          <AlertTriangle className={clsx('w-7 h-7', style.icon)} />
        </div>

        <h2 className="text-lg font-semibold text-primary mb-2">{title}</h2>
        <p className="text-sm text-secondary mb-6 max-w-sm">{message}</p>

        <div className="flex gap-3 w-full">
          <button
            type="button"
            onClick={onCancel}
            disabled={isLoading}
            className="flex-1 px-4 py-2.5 rounded-lg border border-subtle text-secondary hover:bg-hover transition-colors text-sm font-medium disabled:opacity-50"
          >
            {cancelText}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isLoading}
            className={clsx(
              'flex-1 px-4 py-2.5 rounded-lg text-white text-sm font-medium transition-colors disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-offset-2',
              style.button
            )}
          >
            {isLoading ? 'Processing...' : confirmText}
          </button>
        </div>
      </div>
    </Modal>
  )
}
