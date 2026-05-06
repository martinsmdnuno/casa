interface ProgressBarProps {
  percentage: number
  className?: string
  color?: string
}

export default function ProgressBar({ percentage, className = '', color }: ProgressBarProps) {
  const clampedPercentage = Math.min(100, Math.max(0, percentage))

  return (
    <div className={`bg-surface-container-high rounded-full overflow-hidden h-2 ${className}`}>
      <div
        className={`h-full rounded-full transition-all duration-500 ease-out ${color || 'bg-primary'}`}
        style={{ width: `${clampedPercentage}%` }}
      />
    </div>
  )
}
