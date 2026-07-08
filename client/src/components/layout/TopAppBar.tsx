import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../stores/auth.store'
import Icon from '../ui/Icon'

export default function TopAppBar() {
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()

  function handleLogout() {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <header className="sticky top-0 z-40 bg-surface/95 backdrop-blur-sm">
      <div className="max-w-screen-sm mx-auto px-5 py-4 flex items-center justify-between">
        <h1 className="font-headline text-2xl font-semibold text-on-surface tracking-tight">Casa</h1>

        <div className="flex items-center gap-2">
          {user && (
            <span className="text-sm font-label text-on-surface-variant">{user.name}</span>
          )}
          <button
            onClick={handleLogout}
            aria-label="Terminar sessão"
            className="p-2 rounded-full hover:bg-surface-container transition-colors text-on-surface-variant"
          >
            <Icon name="logout" size={20} />
          </button>
        </div>
      </div>
    </header>
  )
}
