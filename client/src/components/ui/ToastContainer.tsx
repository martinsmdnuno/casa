import { useUIStore } from '../../stores/ui.store'
import Toast from './Toast'

export default function ToastContainer() {
  const toasts = useUIStore((state) => state.toasts)
  const removeToast = useUIStore((state) => state.removeToast)

  if (toasts.length === 0) return null

  return (
    <div className="fixed bottom-28 left-4 right-4 z-50 flex flex-col gap-2 pointer-events-none max-w-screen-xl mx-auto">
      {toasts.map((toast) => (
        <div key={toast.id} className="pointer-events-auto">
          <Toast toast={toast} onDismiss={removeToast} />
        </div>
      ))}
    </div>
  )
}
