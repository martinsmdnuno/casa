import { Link } from 'react-router-dom'
import { useAuthStore } from '@/stores/auth.store'

const menuItems = [
  { path: '/perfil', icon: 'person', label: 'Perfil da Trabalhadora', description: 'Dados pessoais e contactos' },
  { path: '/documentos', icon: 'folder_open', label: 'Seguros e Documentos', description: 'Apólices, contratos e ficheiros' },
  { path: '/definicoes', icon: 'settings', label: 'Definições', description: 'Tarifa, horário e utilizadores' },
]

export default function MorePage() {
  const { user, logout } = useAuthStore()

  return (
    <div className="space-y-8">
      <div>
        <p className="text-on-surface-variant font-medium tracking-wide uppercase text-xs mb-2">
          Gestão
        </p>
        <h1 className="font-serif text-4xl font-bold text-on-surface">
          Mais opções
        </h1>
      </div>

      <div className="space-y-3">
        {menuItems.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            className="flex items-center gap-4 bg-surface-container-lowest rounded-2xl px-6 py-5 hover:shadow-sm transition-shadow group"
          >
            <div className="w-12 h-12 rounded-xl bg-surface-container-high flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-on-primary transition-colors">
              <span className="material-symbols-outlined">{item.icon}</span>
            </div>
            <div className="flex-1">
              <p className="font-bold text-on-surface">{item.label}</p>
              <p className="text-sm text-on-surface-variant">{item.description}</p>
            </div>
            <span className="material-symbols-outlined text-outline-variant">chevron_right</span>
          </Link>
        ))}
      </div>

      {/* User info and logout */}
      <div className="pt-4 border-t border-outline-variant/20">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary text-on-primary flex items-center justify-center font-bold">
              {user?.name?.charAt(0) || '?'}
            </div>
            <div>
              <p className="font-semibold text-on-surface">{user?.name}</p>
              <p className="text-xs text-on-surface-variant capitalize">{user?.role}</p>
            </div>
          </div>
          <button
            onClick={logout}
            className="flex items-center gap-2 text-sm text-error font-semibold hover:underline"
          >
            <span className="material-symbols-outlined text-lg">logout</span>
            Terminar sessão
          </button>
        </div>
      </div>
    </div>
  )
}
