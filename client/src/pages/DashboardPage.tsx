import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiGet } from '@/api/client'
import { formatCurrency, formatDuration, capitalizeFirst } from '@/lib/formatters'
import {
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  getDay,
  format,
  isToday,
} from 'date-fns'

// ────────────────────────────────────────
// Types
// ────────────────────────────────────────

interface DashboardSession {
  id: number
  date: string
  start_time: string
  end_time: string
  duration_minutes: number
  worker_count: number
  notes: string | null
}

interface DashboardSummary {
  monthName: string
  year: number
  month: number
  totalAmount: number
  totalMinutes: number
  totalHours: number
  sessionCount: number
  paymentStatus: 'pending' | 'paid'
  paymentDueDate: string
  recentSessions: DashboardSession[]
  loggedDates: string[]
  worker: { name: string; phone: string | null } | null
  previousMonth: {
    totalMinutes: number
    totalHours: number
    totalAmount: number
  }
}

// ────────────────────────────────────────
// Component
// ────────────────────────────────────────

export default function DashboardPage() {
  const [data, setData] = useState<DashboardSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    apiGet<DashboardSummary>('/dashboard/summary')
      .then((result) => {
        setData(result)
        setLoading(false)
      })
      .catch((err) => {
        setError(err.message || 'Erro ao carregar dados')
        setLoading(false)
      })
  }, [])

  if (loading) {
    return (
      <main className="max-w-screen-xl mx-auto px-6 py-8 space-y-8">
        <div className="flex items-center justify-center py-24">
          <span className="material-symbols-outlined text-4xl text-outline-variant animate-spin">
            progress_activity
          </span>
        </div>
      </main>
    )
  }

  if (error || !data) {
    return (
      <main className="max-w-screen-xl mx-auto px-6 py-8 space-y-8">
        <div className="bg-surface-container-lowest rounded-xl p-6 border border-border-subtle shadow-sm">
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <span className="material-symbols-outlined text-4xl text-outline-variant mb-4">
              error_outline
            </span>
            <p className="font-body text-on-surface-variant">{error || 'Erro ao carregar dashboard'}</p>
          </div>
        </div>
      </main>
    )
  }

  const isPaid = data.paymentStatus === 'paid'

  // Trending calculation
  const hoursDiff = data.totalHours - data.previousMonth.totalHours
  const trendingUp = hoursDiff > 0
  const trendingDown = hoursDiff < 0

  return (
    <main className="max-w-screen-xl mx-auto px-6 py-8 space-y-8">

      {/* ── Hero Summary Section ── */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
        <div className="lg:col-span-8">
          <p className="text-on-surface-variant font-medium tracking-wide uppercase text-xs mb-2">
            Resumo Mensal
          </p>
          <h1 className="font-serif text-5xl md:text-6xl font-bold text-primary leading-tight">
            {data.monthName} {data.year}
          </h1>
          <div className="mt-6 flex flex-wrap gap-4 items-center">
            {isPaid ? (
              <span className="px-4 py-1.5 rounded-full bg-primary-fixed text-on-primary-fixed-variant text-sm font-semibold flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-primary"></span>
                Pago
              </span>
            ) : (
              <span className="px-4 py-1.5 rounded-full bg-tertiary-fixed text-on-tertiary-fixed-variant text-sm font-semibold flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-tertiary"></span>
                Pendente
              </span>
            )}
            <p className="text-on-surface-variant text-lg">
              {isPaid
                ? 'Pagamento concluído para este mês.'
                : 'Processamento em curso para o fecho do mês.'}
            </p>
          </div>
        </div>
        <div className="lg:col-span-4 flex flex-col items-end">
          <Link
            to="/registar"
            className="inline-flex items-center justify-center gap-2 font-label font-medium min-h-[48px] px-6 transition-all duration-200 active:scale-95 bg-gradient-to-br from-primary to-primary-container text-on-primary rounded-xl shadow-sm hover:shadow-md"
          >
            <span className="material-symbols-outlined" style={{ fontSize: 20 }}>
              add_circle
            </span>
            Registar Horas
          </Link>
        </div>
      </section>

      {/* ── Bento Grid Stats ── */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">

        {/* Total Acumulado */}
        <div className="bg-surface-container-lowest rounded-xl p-6 shadow-[0_4px_12px_rgba(28,43,35,0.04)]">
          <div className="flex items-center justify-between mb-4">
            <p className="text-on-surface-variant text-sm font-medium">Total Acumulado</p>
            <span className="material-symbols-outlined text-primary" style={{ fontSize: 20 }}>
              euro
            </span>
          </div>
          <p className="font-serif text-4xl font-bold text-on-surface">
            {formatCurrency(data.totalAmount)}
          </p>
          <p className="text-on-surface-variant text-sm mt-2">
            {data.sessionCount} {data.sessionCount === 1 ? 'sessão' : 'sessões'} registadas
          </p>
        </div>

        {/* Horas Registadas */}
        <div className="bg-surface-container-lowest rounded-xl p-6 shadow-[0_4px_12px_rgba(28,43,35,0.04)]">
          <div className="flex items-center justify-between mb-4">
            <p className="text-on-surface-variant text-sm font-medium">Horas Registadas</p>
            <span className="material-symbols-outlined text-primary" style={{ fontSize: 20 }}>
              schedule
            </span>
          </div>
          <p className="font-serif text-4xl font-bold text-on-surface">
            {formatDuration(data.totalMinutes)}
          </p>
          <div className="flex items-center gap-1.5 mt-2">
            {trendingUp && (
              <>
                <span className="material-symbols-outlined text-primary" style={{ fontSize: 16 }}>
                  trending_up
                </span>
                <p className="text-primary text-sm font-medium">
                  +{formatDuration(Math.abs(hoursDiff * 60))} vs mês anterior
                </p>
              </>
            )}
            {trendingDown && (
              <>
                <span className="material-symbols-outlined text-error" style={{ fontSize: 16 }}>
                  trending_down
                </span>
                <p className="text-error text-sm font-medium">
                  -{formatDuration(Math.abs(hoursDiff * 60))} vs mês anterior
                </p>
              </>
            )}
            {!trendingUp && !trendingDown && (
              <p className="text-on-surface-variant text-sm">
                Igual ao mês anterior
              </p>
            )}
          </div>
        </div>

        {/* Worker Profile Quick Card */}
        <div className="bg-gradient-to-br from-primary to-primary-container rounded-xl p-6 shadow-[0_4px_12px_rgba(28,43,35,0.04)] text-on-primary">
          <div className="flex items-center justify-between mb-4">
            <p className="text-on-primary/80 text-sm font-medium">Trabalhadora</p>
            <span className="material-symbols-outlined text-on-primary/80" style={{ fontSize: 20 }}>
              person
            </span>
          </div>
          <p className="font-serif text-2xl font-bold text-on-primary">
            {data.worker?.name || 'Não configurada'}
          </p>
          {data.worker?.phone && (
            <div className="flex items-center gap-3 mt-4">
              <a
                href={`tel:${data.worker.phone}`}
                className="inline-flex items-center gap-1.5 bg-on-primary/15 hover:bg-on-primary/25 text-on-primary rounded-full px-4 py-2 text-sm font-medium transition-colors"
              >
                <span className="material-symbols-outlined" style={{ fontSize: 16 }}>
                  call
                </span>
                Ligar
              </a>
              <a
                href={`https://wa.me/${data.worker.phone.replace(/\s+/g, '').replace(/^\+/, '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 bg-on-primary/15 hover:bg-on-primary/25 text-on-primary rounded-full px-4 py-2 text-sm font-medium transition-colors"
              >
                <span className="material-symbols-outlined" style={{ fontSize: 16 }}>
                  chat
                </span>
                WhatsApp
              </a>
            </div>
          )}
        </div>
      </div>

      {/* ── Calendar + Recent Activity ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

        {/* Mini Calendar */}
        <div className="lg:col-span-4">
          <div className="bg-surface-container-lowest rounded-xl p-6 shadow-[0_4px_12px_rgba(28,43,35,0.04)]">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-on-surface font-semibold text-base">
                {data.monthName} {data.year}
              </h2>
              <span className="material-symbols-outlined text-on-surface-variant" style={{ fontSize: 20 }}>
                calendar_month
              </span>
            </div>
            <MiniCalendar
              year={data.year}
              month={data.month}
              loggedDates={data.loggedDates}
            />
          </div>
        </div>

        {/* Recent Activity */}
        <div className="lg:col-span-8">
          <div className="bg-surface-container-lowest rounded-xl p-6 shadow-[0_4px_12px_rgba(28,43,35,0.04)]">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-on-surface font-semibold text-base">Atividade Recente</h2>
              <Link
                to="/sessoes"
                className="text-primary text-sm font-medium hover:underline"
              >
                Ver todas
              </Link>
            </div>

            {data.recentSessions.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <span className="material-symbols-outlined text-3xl text-outline-variant mb-3">
                  event_busy
                </span>
                <p className="text-on-surface-variant text-sm">
                  Nenhuma sessão registada este mês.
                </p>
              </div>
            ) : (
              <div className="space-y-1">
                {data.recentSessions.slice(0, 3).map((session) => (
                  <RecentSessionRow key={session.id} session={session} hourlyRate={data.totalAmount / Math.max(data.totalHours, 1)} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  )
}

// ────────────────────────────────────────
// Mini Calendar sub-component
// ────────────────────────────────────────

function MiniCalendar({
  year,
  month,
  loggedDates,
}: {
  year: number
  month: number
  loggedDates: string[]
}) {
  const monthDate = new Date(year, month - 1, 1)
  const start = startOfMonth(monthDate)
  const end = endOfMonth(monthDate)
  const days = eachDayOfInterval({ start, end })

  // Monday-first weekday headers
  const dayHeaders = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']

  // Offset: getDay returns 0=Sun. We want Mon=0.
  const startDayOfWeek = getDay(start) // 0=Sun, 1=Mon, ...
  const offset = startDayOfWeek === 0 ? 6 : startDayOfWeek - 1

  const loggedSet = new Set(loggedDates)

  return (
    <div>
      {/* Day headers */}
      <div className="grid grid-cols-7 gap-1 mb-2">
        {dayHeaders.map((d) => (
          <div key={d} className="text-center text-xs font-medium text-on-surface-variant py-1">
            {d}
          </div>
        ))}
      </div>

      {/* Day cells */}
      <div className="grid grid-cols-7 gap-1">
        {/* Empty cells for offset */}
        {Array.from({ length: offset }).map((_, i) => (
          <div key={`empty-${i}`} className="aspect-square" />
        ))}

        {days.map((day) => {
          const dateStr = format(day, 'yyyy-MM-dd')
          const logged = loggedSet.has(dateStr)
          const today = isToday(day)

          return (
            <div
              key={dateStr}
              className={`aspect-square flex flex-col items-center justify-center rounded-lg text-sm relative
                ${today ? 'bg-primary text-on-primary font-bold' : 'text-on-surface'}
                ${!today && logged ? 'font-medium' : ''}
              `}
            >
              <span>{day.getDate()}</span>
              {logged && !today && (
                <span className="absolute bottom-0.5 w-1.5 h-1.5 rounded-full bg-primary"></span>
              )}
              {logged && today && (
                <span className="absolute bottom-0.5 w-1.5 h-1.5 rounded-full bg-on-primary"></span>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ────────────────────────────────────────
// Recent Session Row sub-component
// ────────────────────────────────────────

function RecentSessionRow({
  session,
  hourlyRate,
}: {
  session: DashboardSession
  hourlyRate: number
}) {
  const sessionDate = new Date(session.date + 'T00:00:00')
  const dayName = capitalizeFirst(
    sessionDate.toLocaleDateString('pt-PT', { weekday: 'short' })
  )
  const dayNum = sessionDate.getDate()
  const monthShort = capitalizeFirst(
    sessionDate.toLocaleDateString('pt-PT', { month: 'short' })
  )

  const workers = session.worker_count || 1
  const sessionValue = (session.duration_minutes * workers / 60) * hourlyRate

  return (
    <div className="flex items-center gap-4 py-3 border-b border-border-subtle last:border-b-0">
      {/* Date badge */}
      <div className="flex-shrink-0 w-12 h-12 bg-surface-container rounded-lg flex flex-col items-center justify-center">
        <span className="text-xs text-on-surface-variant leading-none font-medium">{monthShort}</span>
        <span className="text-base font-bold text-on-surface leading-tight">{dayNum}</span>
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <p className="text-on-surface font-medium text-sm truncate">
          {dayName} &middot; {session.start_time} - {session.end_time}
        </p>
        <p className="text-on-surface-variant text-xs mt-0.5">
          {formatDuration(session.duration_minutes)}
          {workers > 1 ? ` \u00b7 ${workers} pessoas` : ''}
          {session.notes ? ` \u2014 ${session.notes}` : ''}
        </p>
      </div>

      {/* Value */}
      <div className="flex-shrink-0 text-right">
        <p className="text-on-surface font-semibold text-sm">
          {formatCurrency(Math.round(sessionValue * 100) / 100)}
        </p>
      </div>
    </div>
  )
}
