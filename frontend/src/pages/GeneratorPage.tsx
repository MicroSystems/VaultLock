import { useState, useCallback } from 'react'
import { passwordApi } from '@/api'
import PasswordStrengthMeter from '@/components/ui/PasswordStrengthMeter'
import { Copy, RefreshCw, Save, Check } from 'lucide-react'
import AddPasswordModal from '@/components/vault/AddPasswordModal'
import toast from 'react-hot-toast'
import clsx from 'clsx'

const DEFAULT_OPTIONS = {
  length: 20,
  uppercase: true,
  lowercase: true,
  numbers: true,
  symbols: true,
  exclude_ambiguous: false,
  pronounceable: false,
}

interface GeneratedPassword {
  password: string
  strength: number
  entropy: number
}

export default function GeneratorPage() {
  const [options, setOptions] = useState(DEFAULT_OPTIONS)
  const [result, setResult] = useState<GeneratedPassword | null>(null)
  const [isGenerating, setIsGenerating] = useState(false)
  const [copied, setCopied] = useState(false)
  const [showSaveModal, setShowSaveModal] = useState(false)
  const [history, setHistory] = useState<GeneratedPassword[]>([])

  const generate = useCallback(async (opts = options) => {
    setIsGenerating(true)
    try {
      const res = await passwordApi.generate(opts)
      const generated = res.data
      setResult(generated)
      setHistory(prev => [generated, ...prev.slice(0, 9)])
    } catch {
      toast.error('Generation failed')
    } finally {
      setIsGenerating(false)
    }
  }, [options])

  const handleOptionChange = (key: string, value: boolean | number) => {
    const next = { ...options, [key]: value }
    setOptions(next)
  }

  const handleCopy = () => {
    if (!result) return
    navigator.clipboard.writeText(result.password)
    setCopied(true)
    toast.success('Copied!')
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-gray-100">Password Generator</h1>
        <p className="text-sm text-surface-400 mt-0.5">Generate cryptographically secure passwords</p>
      </div>

      <div className="claude-card p-5">
        <div className="flex items-center gap-3 mb-4">
          <div className={clsx(
            'flex-1 px-4 py-3.5 bg-gray-50 dark:bg-surface-950/80 rounded-xl border font-mono text-base tracking-wider',
            result ? 'border-claude-500/25 text-claude-600 dark:text-claude-200' : 'border-gray-200 dark:border-surface-700/20 text-gray-400 dark:text-surface-600'
          )}>
            {result?.password ?? 'Click Generate to create a password'}
          </div>
          <button
            onClick={handleCopy}
            disabled={!result}
            className={clsx(
              'p-3 rounded-xl transition-all duration-200',
              result
                ? copied
                  ? 'bg-emerald-500/20 text-emerald-500 dark:text-emerald-400'
                  : 'bg-gray-100 dark:bg-surface-800/60 text-gray-400 dark:text-surface-400 hover:bg-gray-200 dark:hover:bg-surface-700/60 hover:text-gray-700 dark:hover:text-gray-200'
                : 'bg-gray-100 dark:bg-surface-900/80 text-gray-300 dark:text-surface-700 cursor-not-allowed'
            )}
            title="Copy"
          >
            {copied ? <Check className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
          </button>
        </div>

        {result && (
          <div className="space-y-3">
            <PasswordStrengthMeter strength={result.strength} />
            <div className="flex gap-4 text-xs text-surface-500">
              <span>Entropy: <span className="text-gray-300 font-medium">{result.entropy} bits</span></span>
              <span>Length: <span className="text-gray-300 font-medium">{result.password.length} chars</span></span>
            </div>
          </div>
        )}
      </div>

      <div className="claude-card p-5 space-y-5">
        <h2 className="text-sm font-semibold text-gray-200">Options</h2>

        <div>
          <div className="flex justify-between mb-2">
            <label className="text-sm text-surface-400">Password Length</label>
            <span className="text-sm font-semibold text-claude-400 font-mono">{options.length}</span>
          </div>
          <input
            type="range"
            min={8}
            max={128}
            value={options.length}
            onChange={e => handleOptionChange('length', Number(e.target.value))}
            className="w-full h-2 bg-surface-800/60 rounded-full appearance-none cursor-pointer
                       [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4
                       [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full
                       [&::-webkit-slider-thumb]:bg-claude-500 [&::-webkit-slider-thumb]:cursor-pointer
                       [&::-webkit-slider-thumb]:shadow-sm"
          />
          <div className="flex justify-between text-xs text-surface-600 mt-1">
            <span>8</span>
            <span>128</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {[
            { key: 'uppercase', label: 'Uppercase (A-Z)' },
            { key: 'lowercase', label: 'Lowercase (a-z)' },
            { key: 'numbers', label: 'Numbers (0-9)' },
            { key: 'symbols', label: 'Symbols (!@#...)' },
            { key: 'exclude_ambiguous', label: 'Exclude Ambiguous' },
            { key: 'pronounceable', label: 'Pronounceable' },
          ].map(({ key, label }) => (
            <label key={key} className="flex items-center gap-3 cursor-pointer group">
              <div
                onClick={() => handleOptionChange(key, !options[key as keyof typeof options])}
                className={clsx(
                  'relative w-9 h-5 rounded-full transition-colors duration-200 flex-shrink-0',
                  options[key as keyof typeof options] ? 'bg-claude-600' : 'bg-surface-700/60'
                )}
              >
                <div className={clsx(
                  'absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform duration-200',
                  options[key as keyof typeof options] ? 'translate-x-4' : 'translate-x-0'
                )} />
              </div>
              <span className="text-sm text-surface-400 group-hover:text-gray-300 transition-colors">{label}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="flex gap-3">
        <button
          onClick={() => generate()}
          disabled={isGenerating}
          className="claude-btn-primary flex-1 flex items-center justify-center gap-2 py-3"
        >
          <RefreshCw className={clsx('w-4 h-4', isGenerating && 'animate-spin')} />
          {isGenerating ? 'Generating...' : 'Generate Password'}
        </button>
        {result && (
          <button
            onClick={() => setShowSaveModal(true)}
            className="claude-btn-secondary flex items-center gap-2 px-5"
          >
            <Save className="w-4 h-4" />
            Save
          </button>
        )}
      </div>

      {history.length > 0 && (
        <div className="claude-card p-5">
          <h2 className="text-sm font-semibold text-gray-200 mb-3">Recent Passwords</h2>
          <div className="space-y-2">
            {history.map((h, i) => (
              <div key={i} className="flex items-center gap-3 py-2 border-b border-surface-800/30 last:border-0">
                <code className="flex-1 text-xs font-mono text-surface-400 truncate">{h.password}</code>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <span className="text-xs text-surface-600">{h.strength}%</span>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(h.password)
                      toast.success('Copied!')
                    }}
                    className="p-1.5 text-surface-600 hover:text-gray-300 hover:bg-surface-800/50 rounded transition-all"
                  >
                    <Copy className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {showSaveModal && result && (
        <AddPasswordModal
          onClose={() => setShowSaveModal(false)}
          editEntry={{ password: result.password, password_strength: result.strength }}
        />
      )}
    </div>
  )
}
