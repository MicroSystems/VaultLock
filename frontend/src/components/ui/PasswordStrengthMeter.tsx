import clsx from 'clsx'

interface Props {
  strength: number // 0-100
  showLabel?: boolean
  size?: 'sm' | 'md'
}

function getStrengthLabel(strength: number): { label: string; color: string } {
  if (strength < 20) return { label: 'Very Weak', color: 'text-red-400' }
  if (strength < 40) return { label: 'Weak', color: 'text-red-400' }
  if (strength < 60) return { label: 'Fair', color: 'text-amber-400' }
  if (strength < 80) return { label: 'Strong', color: 'text-emerald-400' }
  return { label: 'Very Strong', color: 'text-green-400' }
}

function getBarColor(strength: number): string {
  if (strength < 20) return 'bg-red-500'
  if (strength < 40) return 'bg-red-400'
  if (strength < 60) return 'bg-amber-400'
  if (strength < 80) return 'bg-emerald-400'
  return 'bg-green-400'
}

export default function PasswordStrengthMeter({ strength, showLabel = true, size = 'md' }: Props) {
  const { label, color } = getStrengthLabel(strength)
  const barColor = getBarColor(strength)

  return (
    <div className="space-y-1.5">
      <div className={clsx('w-full bg-gray-800 rounded-full', size === 'sm' ? 'h-1' : 'h-1.5')}>
        <div
          className={clsx('h-full rounded-full transition-all duration-500', barColor)}
          style={{ width: `${strength}%` }}
        />
      </div>
      {showLabel && (
        <div className="flex justify-between items-center">
          <span className={clsx('text-xs font-medium', color)}>{label}</span>
          <span className="text-xs text-gray-600">{strength}/100</span>
        </div>
      )}
    </div>
  )
}
