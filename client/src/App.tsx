import { Routes, Route, Navigate } from 'react-router-dom'
import { useEffect, type ReactNode } from 'react'
import { useAuthStore } from './stores/auth.store'
import AppShell from './components/layout/AppShell'
import LoginPage from './pages/LoginPage'
import ChangePinPage from './pages/ChangePinPage'
import PrincipalPage from './pages/PrincipalPage'
import HistoricoPage from './pages/HistoricoPage'
import ResumoPage from './pages/ResumoPage'
import DefinicoesPage from './pages/DefinicoesPage'
import ToastContainer from './components/ui/ToastContainer'

function PrivateRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuthStore()
  if (loading) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center">
        <span className="material-symbols-outlined text-4xl text-primary animate-spin">
          progress_activity
        </span>
      </div>
    )
  }
  if (!user) return <Navigate to="/login" replace />
  if (user.needs_pin_change) return <Navigate to="/alterar-pin" replace />
  return <>{children}</>
}

function ChangePinRoute() {
  const { user, loading } = useAuthStore()
  if (loading) return null
  if (!user) return <Navigate to="/login" replace />
  if (!user.needs_pin_change) return <Navigate to="/" replace />
  return <ChangePinPage />
}

export default function App() {
  const { setUser } = useAuthStore()

  useEffect(() => {
    fetch('/api/auth/me')
      .then((res) => {
        if (res.ok) return res.json()
        throw new Error('Not authenticated')
      })
      .then((data) => setUser(data.user))
      .catch(() => setUser(null))
  }, [setUser])

  return (
    <>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/alterar-pin" element={<ChangePinRoute />} />
        <Route
          path="/"
          element={
            <PrivateRoute>
              <AppShell />
            </PrivateRoute>
          }
        >
          <Route index element={<PrincipalPage />} />
          <Route path="historico" element={<HistoricoPage />} />
          <Route path="resumo" element={<ResumoPage />} />
          <Route path="definicoes" element={<DefinicoesPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <ToastContainer />
    </>
  )
}
