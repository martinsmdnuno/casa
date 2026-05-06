import Icon from './Icon'

interface ButtonProps {
  variant?: 'primary' | 'secondary' | 'ghost'
  children: React.ReactNode
  onClick?: () => void
  disabled?: boolean
  className?: string
  icon?: string
  fullWidth?: boolean
  type?: 'button' | 'submit' | 'reset'
}

export default function Button({
  variant = 'primary',
  children,
  onClick,
  disabled = false,
  className = '',
  icon,
  fullWidth = false,
  type = 'button',
}: ButtonProps) {
  const base =
    'inline-flex items-center justify-center gap-2 font-label font-medium min-h-[48px] px-6 transition-all duration-200 active:scale-95 disabled:opacity-50 disabled:pointer-events-none'

  const variants = {
    primary:
      'bg-gradient-to-br from-primary to-primary-container text-on-primary rounded-xl shadow-sm hover:shadow-md',
    secondary:
      'bg-surface-container-high text-on-surface rounded-xl hover:bg-surface-container-highest',
    ghost:
      'bg-transparent text-primary hover:underline px-2',
  }

  const widthClass = fullWidth ? 'w-full' : ''

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`${base} ${variants[variant]} ${widthClass} ${className}`}
    >
      {icon && <Icon name={icon} size={20} />}
      {children}
    </button>
  )
}
