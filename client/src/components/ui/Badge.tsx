interface BadgeProps {
  variant: 'pending' | 'paid' | 'info'
  children: React.ReactNode
  className?: string
}

export default function Badge({ variant, children, className = '' }: BadgeProps) {
  const variants = {
    pending: 'bg-tertiary-fixed/30 text-tertiary',
    paid: 'bg-primary-fixed/30 text-primary',
    info: 'bg-surface-container text-on-surface-variant',
  }

  return (
    <span
      className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium font-label ${variants[variant]} ${className}`}
    >
      {children}
    </span>
  )
}
