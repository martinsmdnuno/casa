import Icon from './Icon'

interface InputProps {
  label?: string
  type?: string
  value: string | number
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void
  placeholder?: string
  icon?: string
  error?: string
  className?: string
  name?: string
  disabled?: boolean
  min?: string | number
  max?: string | number
  step?: string | number
}

export default function Input({
  label,
  type = 'text',
  value,
  onChange,
  placeholder,
  icon,
  error,
  className = '',
  name,
  disabled = false,
  min,
  max,
  step,
}: InputProps) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      {label && (
        <label className="text-sm font-label font-medium text-on-surface-variant">
          {label}
        </label>
      )}
      <div className="relative">
        {icon && (
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-muted">
            <Icon name={icon} size={20} />
          </div>
        )}
        <input
          type={type}
          name={name}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          disabled={disabled}
          min={min}
          max={max}
          step={step}
          className={`w-full bg-surface-card rounded-lg px-4 py-3 text-on-surface border border-border-subtle focus:ring-2 focus:ring-primary/40 focus:border-transparent outline-none placeholder:text-muted/60 font-body text-base transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed ${
            icon ? 'pl-10' : ''
          } ${error ? 'border-error ring-1 ring-error/30' : ''}`}
        />
      </div>
      {error && (
        <p className="text-sm text-error flex items-center gap-1">
          <Icon name="error" size={16} />
          {error}
        </p>
      )}
    </div>
  )
}
