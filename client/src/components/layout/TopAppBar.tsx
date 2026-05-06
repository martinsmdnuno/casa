import { useAuthStore } from '../../stores/auth.store'
import Icon from '../ui/Icon'
import Avatar from '../ui/Avatar'

export default function TopAppBar() {
  const user = useAuthStore((state) => state.user)

  return (
    <header className="sticky top-0 z-40 bg-surface/95 backdrop-blur-sm">
      <div className="max-w-screen-xl mx-auto px-6 py-4 flex items-center justify-between">
        {/* Logo */}
        <h1 className="font-headline text-2xl font-semibold text-on-surface tracking-tight">
          Casa
        </h1>

        {/* Right side */}
        <div className="flex items-center gap-3">
          <button className="relative p-2 rounded-full hover:bg-surface-container transition-colors">
            <Icon name="notifications" size={22} className="text-on-surface-variant" />
            {/* Notification dot */}
            {/* <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-tertiary rounded-full" /> */}
          </button>

          {user && (
            <Avatar name={user.name} size="sm" />
          )}
        </div>
      </div>
    </header>
  )
}
