import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from './stores/auth.store'
import { useEffect } from 'react'
import AppShell from './components/layout/AppShell'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import ChangePinPage from './pages/ChangePinPage'
import OnboardingPage from './pages/OnboardingPage'
import DashboardPage from './pages/DashboardPage'
import RegisterHoursPage from './pages/RegisterHoursPage'
import CalendarPage from './pages/CalendarPage'
import PaymentsPage from './pages/PaymentsPage'
import WorkerProfilePage from './pages/WorkerProfilePage'
import SettingsPage from './pages/SettingsPage'
import InsuranceDocsPage from './pages/InsuranceDocsPage'
import MorePage from './pages/MorePage'
import AdminPage from './pages/AdminPage'
import TermsPage from './pages/TermsPage'
import PrivacyPage from './pages/PrivacyPage'
import ToastContainer from './components/ui/ToastContainer'

function PrivateRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuthStore()
  if (loading) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center">
        <div className="text-primary">
          <span className="material-symbols-outlined text-4xl animate-spin">progress_activity</span>
        </div>
      </div>
    )
  }
  if (!user) return <Navigate to="/login" replace />
  if (user.needs_pin_change && !user.isDemo) return <Navigate to="/alterar-pin" replace />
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
  const { setUser, setLoading } = useAuthStore()

  useEffect(() => {
    fetch('/api/auth/me')
      .then((res) => {
        if (res.ok) return res.json()
        throw new Error('Not authenticated')
      })
      .then((data) => setUser(data.user))
      .catch(() => setUser(null))
  }, [setUser, setLoading])

  return (
    <>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/criar-conta" element={<RegisterPage />} />
        <Route path="/termos" element={<TermsPage />} />
        <Route path="/privacidade" element={<PrivacyPage />} />
        <Route path="/alterar-pin" element={<ChangePinRoute />} />
        <Route
          path="/"
          element={
            <PrivateRoute>
              <AppShell />
            </PrivateRoute>
          }
        >
          <Route index element={<DashboardPage />} />
          <Route path="registar" element={<RegisterHoursPage />} />
          <Route path="calendario" element={<CalendarPage />} />
          <Route path="pagamentos" element={<PaymentsPage />} />
          <Route path="perfil" element={<WorkerProfilePage />} />
          <Route path="definicoes" element={<SettingsPage />} />
          <Route path="documentos" element={<InsuranceDocsPage />} />
          <Route path="mais" element={<MorePage />} />
          <Route path="onboarding" element={<OnboardingPage />} />
          <Route path="admin" element={<AdminPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <ToastContainer />
    </>
  )
}
