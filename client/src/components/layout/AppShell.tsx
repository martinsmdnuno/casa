import { Outlet, useLocation, NavLink } from 'react-router-dom'
import { useEffect } from 'react'
import TopAppBar from './TopAppBar'
import ToastContainer from '../ui/ToastContainer'
import Icon from '../ui/Icon'
import { useAuthStore } from '@/stores/auth.store'
import { navigationItems } from '@/lib/constants'
import type { NavItem } from '@/lib/constants'

export default function AppShell() {
  const { user } = useAuthStore()
  const location = useLocation()

  // Track page views
  useEffect(() => {
    if (!user) return
    fetch('/api/admin/pageview', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: location.pathname }),
    }).catch(() => {
      // Silently ignore tracking errors
    })
  }, [location.pathname, user])

  return (
    <div className="min-h-screen bg-surface font-body text-on-surface">
      {/* Demo mode banner */}
      {user?.isDemo && (
        <div className="bg-amber-500 text-white text-center py-2 px-4 font-label text-sm font-semibold flex items-center justify-center gap-2">
          <span className="material-symbols-outlined text-base">visibility</span>
          Modo demonstração — os dados não são guardados
        </div>
      )}

      <TopAppBar />

      <main className="pb-24 max-w-screen-xl mx-auto px-6 py-6">
        <Outlet />
      </main>

      {/* Bottom nav with conditional admin link */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white/80 backdrop-blur-md shadow-[0_-4px_12px_rgba(28,43,35,0.06)]">
        <div className="max-w-screen-xl mx-auto px-2 py-2 flex items-center justify-around">
          {navigationItems.map((item: NavItem) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 px-4 py-2 rounded-xl transition-all duration-200 ${
                  isActive
                    ? 'bg-primary/10 text-primary'
                    : 'text-muted hover:text-on-surface-variant'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    name={isActive ? item.iconFilled : item.icon}
                    filled={isActive}
                    size={22}
                  />
                  <span className="text-[11px] font-label font-medium leading-tight">
                    {item.label}
                  </span>
                </>
              )}
            </NavLink>
          ))}
          {user?.isSuperAdmin && (
            <NavLink
              to="/admin"
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 px-4 py-2 rounded-xl transition-all duration-200 ${
                  isActive
                    ? 'bg-primary/10 text-primary'
                    : 'text-muted hover:text-on-surface-variant'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    name="admin_panel_settings"
                    filled={isActive}
                    size={22}
                  />
                  <span className="text-[11px] font-label font-medium leading-tight">
                    Admin
                  </span>
                </>
              )}
            </NavLink>
          )}
        </div>
        {/* Safe area padding for iOS */}
        <div className="h-[env(safe-area-inset-bottom)]" />
      </nav>

      <ToastContainer />
    </div>
  )
}
