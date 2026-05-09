import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
  withCredentials: true,
})

const sanctumApi = axios.create({
  baseURL: '/',
  withCredentials: true,
})

// Request interceptor - attach token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('vaultlock_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  config.headers['X-Device-Name'] = 'web'
  return config
})

// Response interceptor - handle auth errors globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('vaultlock_token')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

export default api

// Auth
export const authApi = {
  csrf: () => sanctumApi.get('/sanctum/csrf-cookie'),
  register: async (data: RegisterData) => {
    await authApi.csrf()
    return api.post('/register', data)
  },
  login: async (data: LoginData) => {
    await authApi.csrf()
    return api.post('/login', data)
  },
  logout: () => api.post('/logout'),
  logoutAll: () => api.post('/logout-all'),
  me: () => api.get('/me'),
  sessions: () => api.get('/sessions'),
  revokeSession: (id: number) => api.delete(`/sessions/${id}`),
}

// Passwords
export const passwordApi = {
  list: (params?: Record<string, unknown>) => api.get('/passwords', { params }),
  create: (data: unknown) => api.post('/passwords', data),
  update: (id: number, data: unknown) => api.put(`/passwords/${id}`, data),
  delete: (id: number) => api.delete(`/passwords/${id}`),
  restore: (id: number) => api.post(`/passwords/${id}/restore`),
  reveal: (id: number) => api.get(`/passwords/${id}/reveal`),
  history: (id: number) => api.get(`/passwords/${id}/history`),
  toggleFavorite: (id: number) => api.post(`/passwords/${id}/favorite`),
  generate: (options?: Record<string, unknown>) => api.post('/passwords/generate', options),
  checkStrength: (password: string) => api.post('/passwords/check-strength', { password }),
  importCsv: (formData: FormData) => api.post('/passwords/import', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  export: () => api.get('/passwords/export', { responseType: 'blob' }),
  trash: () => api.get('/passwords/trash'),
}

// Vaults
export const vaultApi = {
  list: () => api.get('/vaults'),
  create: (data: unknown) => api.post('/vaults', data),
  update: (id: number, data: unknown) => api.put(`/vaults/${id}`, data),
  delete: (id: number) => api.delete(`/vaults/${id}`),
}

// Tags
export const tagApi = {
  list: () => api.get('/tags'),
  create: (data: unknown) => api.post('/tags', data),
  update: (id: number, data: unknown) => api.put(`/tags/${id}`, data),
  delete: (id: number) => api.delete(`/tags/${id}`),
}

// Audit
export const auditApi = {
  list: () => api.get('/audit-logs'),
  stats: () => api.get('/audit-logs/stats'),
}

// Types
export interface RegisterData {
  name: string
  email: string
  password: string
  password_confirmation: string
}

export interface LoginData {
  email: string
  password: string
}
