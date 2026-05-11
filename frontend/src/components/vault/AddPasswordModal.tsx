import { useState, useCallback, useEffect } from 'react'
import Modal from '@/components/ui/Modal'
import PasswordStrengthMeter from '@/components/ui/PasswordStrengthMeter'
import { useVaultStore } from '@/store/vaultStore'
import { passwordApi } from '@/api'
import { Eye, EyeOff, RefreshCw, Wand2, Key, Copy, Check, ExternalLink } from 'lucide-react'
import toast from 'react-hot-toast'
import clsx from 'clsx'

interface Props {
  onClose: () => void
  editEntry?: any
  viewMode?: boolean
}

const CATEGORIES = [
  { value: 'login', label: 'Login' },
  { value: 'card', label: 'Credit Card' },
  { value: 'identity', label: 'Identity' },
  { value: 'secure_note', label: 'Secure Note' },
  { value: 'api_key', label: 'API Key' },
  { value: 'ssh_key', label: 'SSH Key' },
  { value: 'other', label: 'Other' },
]

export default function AddPasswordModal({ onClose, editEntry, viewMode = false }: Props) {
  const { createEntry, updateEntry, vaults } = useVaultStore()
  const [showPassword, setShowPassword] = useState(false)
  const [revealedPassword, setRevealedPassword] = useState('')
  const [isLoadingPassword, setIsLoadingPassword] = useState(false)
  const [copiedField, setCopiedField] = useState<string | null>(null)

  useEffect(() => {
    // Only reveal password when viewing, not when editing
    if (viewMode && editEntry?.id) {
      setIsLoadingPassword(true)
      setRevealedPassword('')
      passwordApi.reveal(editEntry.id)
        .then(res => setRevealedPassword(res.data.data?.password ?? res.data.password))
        .catch(err => {
          console.error('Failed to reveal password:', err)
          toast.error('Failed to reveal password')
        })
        .finally(() => setIsLoadingPassword(false))
    } else if (editEntry && !viewMode) {
      // In edit mode, fetch the password to allow editing
      setIsLoadingPassword(true)
      setRevealedPassword('')
      passwordApi.reveal(editEntry.id)
        .then(res => {
          const pwd = res.data.data?.password ?? res.data.password
          setRevealedPassword(pwd)
          setForm(prev => ({ ...prev, password: pwd }))
        })
        .catch(err => {
          console.error('Failed to reveal password:', err)
        })
        .finally(() => setIsLoadingPassword(false))
    }
  }, [viewMode, editEntry?.id])

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [strength, setStrength] = useState(editEntry?.password_strength ?? 0)
  const [form, setForm] = useState({
    title: editEntry?.title ?? '',
    username: editEntry?.username ?? '',
    password: '',
    url: editEntry?.url ?? '',
    notes: editEntry?.notes ?? '',
    category: editEntry?.category ?? 'login',
    vault_id: editEntry?.vault_id ?? vaults.find(v => v.is_default)?.id ?? '',
    tags: [] as string[],
    api_key_value: editEntry?.custom_fields?.api_key_value ?? '',
    api_key_prefix: editEntry?.custom_fields?.api_key_prefix ?? '',
    endpoint: editEntry?.custom_fields?.endpoint ?? '',
    card_number: editEntry?.custom_fields?.card_number ?? '',
    card_holder: editEntry?.custom_fields?.card_holder ?? '',
    expiry: editEntry?.custom_fields?.expiry ?? '',
    cvv: editEntry?.custom_fields?.cvv ?? '',
  })

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setForm(prev => ({ ...prev, [name]: value }))

    if (name === 'password' && value) {
      checkStrength(value)
    }
  }, [])

  const checkStrength = async (password: string) => {
    try {
      const res = await passwordApi.checkStrength(password)
      setStrength(res.data.strength)
    } catch {}
  }

  const copyToClipboard = async (text: string, field: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedField(field)
      toast.success('Copied!')
      setTimeout(() => setCopiedField(null), 2000)
    } catch {
      toast.error('Failed to copy')
    }
  }

  const generatePassword = async () => {
    try {
      const res = await passwordApi.generate({
        length: 20,
        uppercase: true,
        lowercase: true,
        numbers: true,
        symbols: true,
      })
      setForm(prev => ({ ...prev, password: res.data.password }))
      setStrength(res.data.strength)
    } catch {
      toast.error('Failed to generate password')
    }
  }

  const formatCardNumber = (value: string) =>
    value.replace(/\D/g, '').replace(/(.{4})/g, '$1 ').trim().slice(0, 19)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!form.title) {
      toast.error('Title is required')
      return
    }

    const isApiKey = form.category === 'api_key'
    const isCard = form.category === 'card'

    // API Key validation
    if (isApiKey && !form.api_key_value && !editEntry) {
      toast.error('API Key is required')
      return
    }

    // Credit Card validation
    if (isCard && !form.card_number && !editEntry) {
      toast.error('Card number is required')
      return
    }

    // Regular password validation (skip for API keys and cards)
    if (!isApiKey && !isCard && !form.password && !editEntry) {
      toast.error('Password is required')
      return
    }

    setIsSubmitting(true)
    try {
      const payload: Record<string, unknown> = {
        title: form.title,
        username: form.username || undefined,
        password: isApiKey || isCard ? undefined : (form.password || undefined),
        url: form.url || undefined,
        category: form.category,
        vault_id: form.vault_id || undefined,
        tags: form.tags,
        notes: form.notes || undefined,
      }

      if (isCard) {
        const custom: Record<string, string> = {}
        if (form.card_number) custom.card_number = form.card_number.replace(/\s/g, '')
        if (form.card_holder) custom.card_holder = form.card_holder
        if (form.expiry) custom.expiry = form.expiry
        if (form.cvv) custom.cvv = form.cvv
        payload.custom_fields = custom
      }

      if (editEntry) {
        await updateEntry(editEntry.id, payload)
        toast.success('Password updated!')
      } else {
        await createEntry(payload)
        toast.success('Password saved!')
      }
      onClose()
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Something went wrong'
      toast.error(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Modal title={viewMode ? 'View Password' : editEntry ? 'Edit Password' : 'Add Password'} open onClose={onClose} size="lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Category + Title */}
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium text-secondary mb-1.5">Category</label>
            <select
              name="category"
              value={form.category}
              onChange={handleChange}
              className="input-field"
              disabled={viewMode}
            >
              {CATEGORIES.map(c => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
          </div>
          <div className="col-span-2">
            <label className="block text-xs font-medium text-secondary mb-1.5">Title</label>
            <input
              name="title"
              value={form.title}
              onChange={handleChange}
              placeholder="e.g. Gmail, Netflix..."
              className="input-field"
              required
              readOnly={viewMode}
            />
          </div>
        </div>

        {form.category === 'api_key' ? (
          <>
            <div>
              <label className="block text-xs font-medium text-secondary mb-1.5">API Key *</label>
              <div className="relative">
                <input
                  value={form.api_key_value}
                  onChange={e => setForm(prev => ({ ...prev, api_key_value: e.target.value }))}
                  placeholder="sk-..."
                  className="input-field pr-10 font-mono"
                  required={!editEntry}
                />
                <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                  {viewMode && form.api_key_value && (
                    <button
                      type="button"
                      onClick={() => copyToClipboard(form.api_key_value, 'api_key')}
                      className="p-1.5 text-muted hover:text-primary transition-colors"
                      title="Copy API key"
                    >
                      {copiedField === 'api_key' ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={generatePassword}
                    className="p-1.5 text-claude-500 dark:text-claude-400 hover:text-claude-600 dark:hover:text-claude-300 transition-colors"
                    title="Generate API key"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-secondary mb-1.5">Prefix</label>
                <input
                  value={form.api_key_prefix}
                  onChange={e => setForm(prev => ({ ...prev, api_key_prefix: e.target.value }))}
                  placeholder="Bearer"
                  className="input-field font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-secondary mb-1.5">Endpoint</label>
                <input
                  value={form.endpoint}
                  onChange={e => setForm(prev => ({ ...prev, endpoint: e.target.value }))}
                  placeholder="https://api.example.com"
                  className="input-field"
                />
              </div>
            </div>
          </>
        ) : (
          <>
            <div>
              <label className="block text-xs font-medium text-secondary mb-1.5">Website URL</label>
              <div className="relative">
                <input
                  name="url"
                  value={form.url}
                  onChange={handleChange}
                  placeholder="https://example.com"
                  className="input-field"
                  readOnly={viewMode}
                />
                {viewMode && form.url && (
                  <a
                    href={form.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-muted hover:text-primary transition-colors"
                    title="Open website"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-secondary mb-1.5">User name</label>
              <div className="relative">
                <input
                  name="username"
                  value={form.username}
                  onChange={handleChange}
                  placeholder="john@example.com"
                  className="input-field"
                  readOnly={viewMode}
                />
                {viewMode && form.username && (
                  <button
                    type="button"
                    onClick={() => copyToClipboard(form.username, 'username')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-muted hover:text-primary transition-colors"
                    title="Copy username"
                  >
                    {copiedField === 'username' ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-secondary mb-1.5">
                Password {!editEntry && '*'}
              </label>
              <div className="relative">
                {isLoadingPassword ? (
                  <div className="input-field pr-20 font-mono flex items-center text-tertiary">
                    Loading...
                  </div>
                ) : (
                  <input
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    value={viewMode ? revealedPassword : (form.password || revealedPassword)}
                    onChange={handleChange}
                    placeholder={viewMode ? '' : (editEntry ? 'Leave blank to keep current' : 'Enter or generate password')}
                    className="input-field pr-20 font-mono"
                    required={!editEntry}
                    readOnly={viewMode}
                  />
                )}
                {(viewMode || editEntry) && !isLoadingPassword && (revealedPassword || form.password) && (
                  <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="p-1.5 text-muted hover:text-primary transition-colors"
                      title={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                    {viewMode && (
                      <button
                        type="button"
                        onClick={() => copyToClipboard(revealedPassword || form.password, 'password')}
                        className="p-1.5 text-muted hover:text-primary transition-colors"
                        title="Copy password"
                      >
                        {copiedField === 'password' ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    )}
                    {editEntry && !viewMode && (
                      <>
                        <button
                          type="button"
                          onClick={() => copyToClipboard(form.password || revealedPassword, 'password')}
                          className="p-1.5 text-muted hover:text-primary transition-colors"
                          title="Copy password"
                        >
                          {copiedField === 'password' ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={generatePassword}
                          className="p-1.5 text-claude-500 dark:text-claude-400 hover:text-claude-600 dark:hover:text-claude-300 transition-colors"
                          title="Generate password"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                )}
                {!viewMode && !editEntry && (
                  <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="p-1.5 text-muted hover:text-primary transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={generatePassword}
                      className="p-1.5 text-claude-500 dark:text-claude-400 hover:text-claude-600 dark:hover:text-claude-300 transition-colors"
                      title="Generate password"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
              {form.password && !viewMode && (
                <div className="mt-2">
                  <PasswordStrengthMeter strength={strength} size="sm" />
                </div>
              )}
            </div>
          </>
        )}

        {form.category === 'card' && (
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="block text-xs font-medium text-secondary mb-1.5">Card Number</label>
              <input
                value={formatCardNumber(form.card_number)}
                onChange={e => setForm(prev => ({ ...prev, card_number: e.target.value }))}
                placeholder="4242 4242 4242 4242"
                className="input-field font-mono"
                inputMode="numeric"
                maxLength={19}
              />
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-medium text-secondary mb-1.5">Cardholder Name</label>
              <input
                value={form.card_holder}
                onChange={e => setForm(prev => ({ ...prev, card_holder: e.target.value }))}
                placeholder="John Smith"
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-secondary mb-1.5">Expiry</label>
              <input
                value={form.expiry}
                onChange={e => setForm(prev => ({ ...prev, expiry: e.target.value }))}
                placeholder="MM/YY"
                className="input-field"
                maxLength={5}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-secondary mb-1.5">CVV</label>
              <input
                value={form.cvv}
                onChange={e => setForm(prev => ({ ...prev, cvv: e.target.value.replace(/\D/g, '').slice(0, 4) }))}
                placeholder="123"
                className="input-field font-mono"
                inputMode="numeric"
                maxLength={4}
              />
            </div>
          </div>
        )}

        {/* Vault */}
        {vaults.length > 0 && (
          <div>
            <label className="block text-xs font-medium text-secondary mb-1.5">Vault</label>
            <select
              name="vault_id"
              value={form.vault_id}
              onChange={handleChange}
              className="input-field"
              disabled={viewMode}
            >
              {vaults.map(v => (
                <option key={v.id} value={v.id}>{v.name}</option>
              ))}
            </select>
          </div>
        )}

        {/* Notes */}
        <div>
          <label className="block text-xs font-medium text-secondary mb-1.5">Notes (encrypted)</label>
          <textarea
            name="notes"
            value={form.notes}
            onChange={handleChange}
            placeholder="Optional notes..."
            rows={3}
            className="input-field resize-none"
            readOnly={viewMode}
          />
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className="btn-secondary">
            {viewMode ? 'Close' : 'Cancel'}
          </button>
          {!viewMode && (
            <button type="submit" disabled={isSubmitting} className="btn-primary">
              {isSubmitting ? 'Saving...' : editEntry ? 'Update' : 'Save Password'}
            </button>
          )}
        </div>
      </form>
    </Modal>
  )
}
