interface IconProps {
  name: string
  filled?: boolean
  className?: string
  size?: number
}

export default function Icon({ name, filled, className = '', size = 24 }: IconProps) {
  return (
    <span
      className={`material-symbols-outlined ${filled ? 'filled' : ''} ${className}`}
      style={{ fontSize: size }}
    >
      {name}
    </span>
  )
}
