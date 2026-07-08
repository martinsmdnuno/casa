import { Outlet, NavLink } from 'react-router-dom'
import TopAppBar from './TopAppBar'
import ToastContainer from '../ui/ToastContainer'
import Icon from '../ui/Icon'
import { navigationItems } from '@/lib/constants'
import type { NavItem } from '@/lib/constants'

export default function AppShell() {
  return (
    <div className="min-h-screen bg-surface font-body text-on-surface">
      <TopAppBar />

      <main className="pb-24 max-w-screen-sm mx-auto px-5 py-5">
        <Outlet />
      </main>

      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white/85 backdrop-blur-md shadow-[0_-4px_12px_rgba(28,43,35,0.06)]">
        <div className="max-w-screen-sm mx-auto px-2 py-2 flex items-center justify-around">
          {navigationItems.map((item: NavItem) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 px-4 py-2 rounded-xl transition-all duration-200 ${
                  isActive ? 'bg-primary/10 text-primary' : 'text-muted hover:text-on-surface-variant'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon name={item.icon} filled={isActive} size={24} />
                  <span className="text-[11px] font-label font-medium leading-tight">{item.label}</span>
                </>
              )}
            </NavLink>
          ))}
        </div>
        <div className="h-[env(safe-area-inset-bottom)]" />
      </nav>

      <ToastContainer />
    </div>
  )
}
