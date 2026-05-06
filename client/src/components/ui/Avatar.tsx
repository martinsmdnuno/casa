interface AvatarProps {
  name: string
  imageUrl?: string
  size?: 'sm' | 'md' | 'lg' | 'xl'
  className?: string
}

const sizeMap = {
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-16 h-16 text-xl',
  xl: 'w-32 h-32 text-4xl',
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((part) => part.charAt(0))
    .slice(0, 2)
    .join('')
    .toUpperCase()
}

export default function Avatar({ name, imageUrl, size = 'md', className = '' }: AvatarProps) {
  const initials = getInitials(name)

  return (
    <div
      className={`rounded-full flex items-center justify-center font-label font-semibold overflow-hidden ${sizeMap[size]} ${className}`}
    >
      {imageUrl ? (
        <img
          src={imageUrl}
          alt={name}
          className="w-full h-full object-cover"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center bg-primary-fixed text-primary">
          {initials}
        </div>
      )}
    </div>
  )
}
