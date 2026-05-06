interface PageHeaderProps {
  title: string
  subtitle?: string
  serif?: boolean
  children?: React.ReactNode
}

export default function PageHeader({ title, subtitle, serif = false, children }: PageHeaderProps) {
  return (
    <header className="mb-6">
      <div className="flex items-center justify-between">
        <div>
          <h1
            className={`text-2xl font-bold text-on-surface tracking-tight ${
              serif ? 'font-headline' : 'font-body'
            }`}
          >
            {title}
          </h1>
          {subtitle && (
            <p className="mt-1 text-sm text-on-surface-variant font-body">{subtitle}</p>
          )}
        </div>
        {children && <div className="flex items-center gap-2">{children}</div>}
      </div>
    </header>
  )
}
