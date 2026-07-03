import { useEffect, useState } from 'react'
import Card from '@/components/ui/Card'
import Icon from '@/components/ui/Icon'
import MonthNav from '@/components/MonthNav'
import { getSummary, type MonthSummary } from '@/api/summary'
import { formatCurrency } from '@/lib/formatters'
import { currentMonth } from '@/lib/time'

export default function ResumoPage() {
  const [month, setMonth] = useState(currentMonth())
  const [summary, setSummary] = useState<MonthSummary | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    getSummary(month)
      .then(setSummary)
      .finally(() => setLoading(false))
  }, [month])

  const hours = summary ? summary.person_hours.toFixed(2).replace('.', ',') : '0'

  return (
    <div className="flex flex-col gap-5">
      <MonthNav month={month} onChange={setMonth} />

      {loading || !summary ? (
        <div className="flex justify-center py-20">
          <Icon name="progress_activity" className="animate-spin text-primary" size={36} />
        </div>
      ) : (
        <>
          <Card className="bg-gradient-to-br from-primary to-primary-container text-on-primary text-center py-8">
            <p className="font-label text-sm font-medium opacity-90">Valor a pagar</p>
            <p className="font-headline text-4xl font-semibold mt-1">{formatCurrency(summary.amount)}</p>
          </Card>

          <div className="grid grid-cols-2 gap-3">
            <Card className="text-center !p-5">
              <Icon name="schedule" size={28} className="text-primary mb-1" />
              <p className="font-headline text-2xl font-semibold text-on-surface">{hours}</p>
              <p className="font-body text-xs text-muted mt-0.5">horas-pessoa</p>
            </Card>
            <Card className="text-center !p-5">
              <Icon name="event_available" size={28} className="text-primary mb-1" />
              <p className="font-headline text-2xl font-semibold text-on-surface">{summary.session_count}</p>
              <p className="font-body text-xs text-muted mt-0.5">visitas</p>
            </Card>
          </div>

          <Card className="!p-5">
            <div className="flex items-center justify-between">
              <span className="font-body text-sm text-on-surface-variant">Tarifa aplicada</span>
              <span className="font-body text-sm font-semibold text-on-surface">
                {formatCurrency(summary.rate)}/hora-pessoa
              </span>
            </div>
            {summary.open_session_count > 0 && (
              <div className="flex items-center gap-2 mt-3 text-primary">
                <Icon name="info" size={18} />
                <span className="font-body text-sm">
                  {summary.open_session_count} visita(s) em curso — ainda não contabilizadas
                </span>
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  )
}
