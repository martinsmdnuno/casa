interface CardProps {
  children: React.ReactNode
  className?: string
  onClick?: () => void
}

export default function Card({ children, className = '', onClick }: CardProps) {
  const clickable = onClick ? 'cursor-pointer hover:shadow-md transition-shadow duration-200' : ''

  return (
    <div
      onClick={onClick}
      className={`bg-surface-container-lowest rounded-xl p-6 shadow-[0_4px_12px_rgba(28,43,35,0.04)] ${clickable} ${className}`}
    >
      {children}
    </div>
  )
}
