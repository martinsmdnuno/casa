import { useEffect, useState } from 'react'
import Icon from './Icon'
import type { Toast as ToastType } from '../../stores/ui.store'

interface ToastProps {
  toast: ToastType
  onDismiss: (id: string) => void
}

export default function Toast({ toast, onDismiss }: ToastProps) {
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    requestAnimationFrame(() => setIsVisible(true))
  }, [])

  const icons: Record<ToastType['type'], string> = {
    success: 'check_circle',
    error: 'error',
    info: 'info',
  }

  const colors: Record<ToastType['type'], string> = {
    success: 'bg-primary text-on-primary',
    error: 'bg-error text-on-error',
    info: 'bg-surface-container-high text-on-surface',
  }

  return (
    <div
      className={`flex items-center gap-3 px-4 py-3 rounded-xl shadow-lg ${colors[toast.type]} transition-all duration-300 ${
        isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
      }`}
    >
      <Icon name={icons[toast.type]} size={20} />
      <p className="text-sm font-medium font-body flex-1">{toast.message}</p>
      <button
        onClick={() => onDismiss(toast.id)}
        className="opacity-70 hover:opacity-100 transition-opacity"
      >
        <Icon name="close" size={18} />
      </button>
    </div>
  )
}
