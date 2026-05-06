import Button from '../ui/Button'

interface PageHeaderProps {
  subtitle?: string
  title: string
  description?: string
  action?: {
    label: string
    icon?: string
    onClick: () => void
  }
  className?: string
}

export default function PageHeader({
  subtitle,
  title,
  description,
  action,
  className = '',
}: PageHeaderProps) {
  return (
    <div className={`px-6 pt-2 pb-6 ${className}`}>
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1">
          {subtitle && (
            <p className="uppercase tracking-widest text-xs text-muted font-label font-medium mb-1">
              {subtitle}
            </p>
          )}
          <h2 className="font-headline text-3xl font-semibold text-on-surface leading-tight">
            {title}
          </h2>
          {description && (
            <p className="text-muted text-sm font-body mt-1.5 leading-relaxed">
              {description}
            </p>
          )}
        </div>

        {action && (
          <Button
            variant="primary"
            icon={action.icon}
            onClick={action.onClick}
            className="shrink-0 mt-1"
          >
            {action.label}
          </Button>
        )}
      </div>
    </div>
  )
}
