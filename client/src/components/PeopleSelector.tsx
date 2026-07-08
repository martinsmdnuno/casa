import Icon from './ui/Icon'
import { PEOPLE_QUICK_OPTIONS } from '@/lib/constants'

interface Props {
  value: number
  onChange: (n: number) => void
}

const MAX_PEOPLE = 20

// Selector rápido do nº de pessoas: atalhos 1/2/3 + stepper para outros valores.
export default function PeopleSelector({ value, onChange }: Props) {
  function clamp(n: number) {
    return Math.min(MAX_PEOPLE, Math.max(1, n))
  }

  return (
    <div className="flex items-center gap-2 flex-wrap">
      {PEOPLE_QUICK_OPTIONS.map((n) => (
        <button
          key={n}
          type="button"
          onClick={() => onChange(n)}
          className={`w-12 h-12 rounded-full font-body text-lg font-semibold transition-all duration-150 active:scale-95 ${
            value === n
              ? 'bg-primary text-on-primary shadow-sm'
              : 'bg-surface-container-high text-on-surface hover:bg-surface-container-highest'
          }`}
        >
          {n}
        </button>
      ))}

      <div className="flex items-center gap-1 ml-1 bg-surface-container-high rounded-full px-1">
        <button
          type="button"
          onClick={() => onChange(clamp(value - 1))}
          className="w-10 h-10 rounded-full flex items-center justify-center text-on-surface hover:bg-surface-container-highest active:scale-95 transition-all"
          aria-label="Menos uma pessoa"
        >
          <Icon name="remove" size={20} />
        </button>
        <span
          className={`min-w-8 text-center font-body text-lg font-semibold ${
            value > 3 ? 'text-primary' : 'text-on-surface-variant'
          }`}
        >
          {value}
        </span>
        <button
          type="button"
          onClick={() => onChange(clamp(value + 1))}
          className="w-10 h-10 rounded-full flex items-center justify-center text-on-surface hover:bg-surface-container-highest active:scale-95 transition-all"
          aria-label="Mais uma pessoa"
        >
          <Icon name="add" size={20} />
        </button>
      </div>
    </div>
  )
}
