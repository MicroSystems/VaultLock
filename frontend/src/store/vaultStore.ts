import { create } from 'zustand'
import { passwordApi, vaultApi, tagApi } from '@/api'

export interface PasswordEntry {
  id: number
  vault_id: number
  title: string
  username?: string
  url?: string
  category: string
  is_favorite: boolean
  password_strength: number
  password_changed_at?: string
  expires_at?: string
  is_expired: boolean
  has_notes: boolean
  notes?: string | null
  custom_fields?: Record<string, unknown> | null
  tags: Tag[]
  vault?: { id: number; name: string; color: string }
  created_at: string
  updated_at: string
}

export interface Vault {
  id: number
  name: string
  description?: string
  color: string
  icon: string
  is_default: boolean
  password_entries_count?: number
}

export interface Tag {
  id: number
  name: string
  color: string
}

interface VaultState {
  entries: PasswordEntry[]
  vaults: Vault[]
  tags: Tag[]
  selectedVaultId: number | null
  selectedCategory: string | null
  selectedTagId: number | null
  searchQuery: string
  showFavorites: boolean
  isLoading: boolean
  totalEntries: number
  currentPage: number
  lastPage: number

  // Actions
  fetchEntries: (params?: Record<string, unknown>) => Promise<void>
  fetchVaults: () => Promise<void>
  fetchTags: () => Promise<void>
  createVault: (data: { name: string; description?: string; color?: string }) => Promise<Vault>
  deleteVault: (id: number) => Promise<void>
  createEntry: (data: unknown) => Promise<PasswordEntry>
  updateEntry: (id: number, data: unknown) => Promise<PasswordEntry>
  deleteEntry: (id: number) => Promise<void>
  toggleFavorite: (id: number) => Promise<void>
  setSearch: (query: string) => void
  setSelectedVault: (id: number | null) => void
  setSelectedCategory: (cat: string | null) => void
  setShowFavorites: (show: boolean) => void
}

export const useVaultStore = create<VaultState>((set, get) => ({
  entries: [],
  vaults: [],
  tags: [],
  selectedVaultId: null,
  selectedCategory: null,
  selectedTagId: null,
  searchQuery: '',
  showFavorites: false,
  isLoading: false,
  totalEntries: 0,
  currentPage: 1,
  lastPage: 1,

  fetchEntries: async (params = {}) => {
    set({ isLoading: true })
    try {
      const state = get()
      const queryParams: Record<string, unknown> = { ...params }

      // Add filters from state (only if truthy)
      if (state.searchQuery) queryParams.search = state.searchQuery
      if (state.selectedVaultId) queryParams.vault_id = state.selectedVaultId
      if (state.selectedCategory) queryParams.category = state.selectedCategory
      if (state.showFavorites) queryParams.favorites = true

      const res = await passwordApi.list(queryParams)
      set({
        entries: res.data.data,
        totalEntries: res.data.meta.total,
        currentPage: res.data.meta.current_page,
        lastPage: res.data.meta.last_page,
      })
    } finally {
      set({ isLoading: false })
    }
  },

  fetchVaults: async () => {
    const res = await vaultApi.list()
    set({ vaults: res.data.data })
  },

  fetchTags: async () => {
    const res = await tagApi.list()
    set({ tags: res.data.data })
  },

  createVault: async (data) => {
    const res = await vaultApi.create(data)
    const vault = { ...res.data.data, password_entries_count: 0 }
    set(state => ({ vaults: [...state.vaults, vault] }))
    return vault
  },

  deleteVault: async (id) => {
    const defaultVault = get().vaults.find(v => v.is_default)

    await vaultApi.delete(id)
    set(state => {
      const remainingVaults = state.vaults.filter(v => v.id !== id)

      // Update entries that were in the deleted vault to use the default vault
      const updatedEntries = state.entries.map(e => {
        if (e.vault_id === id && defaultVault) {
          return { ...e, vault_id: defaultVault.id, vault: defaultVault }
        }
        return e
      })

      return {
        vaults: remainingVaults,
        entries: updatedEntries
      }
    })

    // Refresh vaults and entries to get correct counts from server
    await Promise.all([
      get().fetchVaults(),
      get().fetchEntries()
    ])
  },

  createEntry: async (data) => {
    const res = await passwordApi.create(data)
    const entry = res.data.data
    set(state => {
      const updatedVaults = state.vaults.map(v =>
        v.id === entry.vault_id
          ? { ...v, password_entries_count: (v.password_entries_count || 0) + 1 }
          : v
      )
      return {
        entries: [entry, ...state.entries],
        vaults: updatedVaults
      }
    })
    return entry
  },

  updateEntry: async (id, data) => {
    const res = await passwordApi.update(id, data)
    const entry = res.data.data
    set(state => {
      const oldEntry = state.entries.find(e => e.id === id)
      const updatedVaults = state.vaults.map(v => {
        // Decrement old vault count
        if (oldEntry && v.id === oldEntry.vault_id) {
          return { ...v, password_entries_count: Math.max(0, (v.password_entries_count || 1) - 1) }
        }
        // Increment new vault count
        if (v.id === entry.vault_id) {
          return { ...v, password_entries_count: (v.password_entries_count || 0) + 1 }
        }
        return v
      })
      return {
        entries: state.entries.map(e => e.id === id ? entry : e),
        vaults: updatedVaults
      }
    })
    return entry
  },

  deleteEntry: async (id) => {
    const entry = get().entries.find(e => e.id === id)
    await passwordApi.delete(id)
    set(state => ({
      entries: state.entries.filter(e => e.id !== id),
      vaults: state.vaults.map(v =>
        v.id === entry?.vault_id
          ? { ...v, password_entries_count: Math.max(0, (v.password_entries_count || 1) - 1) }
          : v
      )
    }))
  },

  toggleFavorite: async (id) => {
    const res = await passwordApi.toggleFavorite(id)
    set(state => ({
      entries: state.entries.map(e =>
        e.id === id ? { ...e, is_favorite: res.data.is_favorite } : e
      )
    }))
  },

  setSearch: (query) => {
    set({ searchQuery: query })
    get().fetchEntries()
  },

  setSelectedVault: (id) => {
    set({ selectedVaultId: id })
    // Fetch with explicit vault_id to ensure correct behavior
    get().fetchEntries({ vault_id: id })
  },

  setSelectedCategory: (cat) => {
    set({ selectedCategory: cat })
    get().fetchEntries()
  },

  setShowFavorites: (show) => {
    set({ showFavorites: show })
    get().fetchEntries()
  },
}))
