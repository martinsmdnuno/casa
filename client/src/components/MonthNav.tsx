import Icon from './ui/Icon'
import { shiftMonth, formatMonthLabel, currentMonth } from '@/lib/time'

interface Props {
  month: string
  onChange: (month: string) => void
}

export default function MonthNav({ month, onChange }: Props) {
  const isCurrent = month >= currentMonth()

  return (
    <div className="flex items-center justify-between">
      <button
        onClick={() => onChange(shiftMonth(month, -1))}
        className="w-10 h-10 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-surface-container transition-colors"
        aria-label="Mês anterior"
      >
        <Icon name="chevron_left" size={24} />
      </button>

      <p className="font-headline text-lg font-semibold text-on-surface">{formatMonthLabel(month)}</p>

      <button
        onClick={() => !isCurrent && onChange(shiftMonth(month, 1))}
        disabled={isCurrent}
        className="w-10 h-10 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-surface-container transition-colors disabled:opacity-30"
        aria-label="Mês seguinte"
      >
        <Icon name="chevron_right" size={24} />
      </button>
    </div>
  )
}
