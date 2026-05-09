import { useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { useAuthStore } from '@/store/authStore'
import { useTheme } from '@/store/ThemeContext'
import LoginPage from '@/pages/LoginPage'
import RegisterPage from '@/pages/RegisterPage'
import DashboardPage from '@/pages/DashboardPage'
import VaultPage from '@/pages/VaultPage'
import SecurityPage from '@/pages/SecurityPage'
import SettingsPage from '@/pages/SettingsPage'
import GeneratorPage from '@/pages/GeneratorPage'
import TrashPage from '@/pages/TrashPage'
import AppLayout from '@/components/layout/AppLayout'

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, token } = useAuthStore()
  if (!isAuthenticated && !token) {
    return <Navigate to="/login" replace />
  }
  return <>{children}</>
}

function GuestRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuthStore()
  if (isAuthenticated) {
    return <Navigate to="/vault" replace />
  }
  return <>{children}</>
}

export default function App() {
  const { fetchMe, token } = useAuthStore()
  const { theme } = useTheme()

  useEffect(() => {
    if (token) {
      fetchMe()
    }
  }, [token, fetchMe])

  const isDark = theme === 'dark'

  return (
    <BrowserRouter>
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: isDark ? '#262626' : '#ffffff',
            color: isDark ? '#f5f5f5' : '#171717',
            border: isDark ? '1px solid rgba(38,38,38,0.8)' : '1px solid rgba(229,229,229,0.8)',
            borderRadius: '10px',
            fontSize: '14px',
          },
          success: { iconTheme: { primary: '#10b981', secondary: '#fff' } },
          error: { iconTheme: { primary: '#ef4444', secondary: '#fff' } },
        }}
      />
      <Routes>
        <Route path="/login" element={<GuestRoute><LoginPage /></GuestRoute>} />
        <Route path="/register" element={<GuestRoute><RegisterPage /></GuestRoute>} />
        <Route path="/" element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
          <Route index element={<Navigate to="/vault" replace />} />
          <Route path="vault" element={<VaultPage />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="generator" element={<GeneratorPage />} />
          <Route path="security" element={<SecurityPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="trash" element={<TrashPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/vault" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
