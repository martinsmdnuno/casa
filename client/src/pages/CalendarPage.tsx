import { useState, useEffect, useCallback } from 'react'
import {
  startOfMonth,
  getDay,
  addMonths,
  subMonths,
  format,
} from 'date-fns'
import { pt } from 'date-fns/locale/pt'
import Icon from '@/components/ui/Icon'
import { capitalizeFirst, formatCurrency, formatDuration } from '@/lib/formatters'
import { apiPost, apiPut, apiDelete } from '@/api/client'
import { useUIStore } from '@/stores/ui.store'

// ── Types ───────────────────────────────────────────────────────

interface WorkSession {
  id: number
  date: string
  start_time: string
  end_time: string
  duration_minutes: number
  worker_count: number
  notes: string | null
}

interface CalendarDay {
  date: string
  dayOfWeek: number
  isToday: boolean
  isWeekend: boolean
  isHoliday: boolean
  holidayName: string | null
  isScheduled: boolean
  isLogged: boolean
  session: WorkSession | null
  isCancelled: boolean
  cancelReason: string | null
  isExtra: boolean
  isPaymentDay: boolean
  exceptionId: number | null
  scheduledStartTime: string | null
  scheduledEndTime: string | null
}

interface MonthSummary {
  hoursLogged: number
  hoursExpected: number
  amountAccrued: number
  paymentDueDate: string
  paymentStatus: string
}

interface CalendarMonth {
  days: CalendarDay[]
  summary: MonthSummary
}

// ── Weekday header (Mon-first, Portuguese) ──────────────────────

const WEEKDAY_HEADERS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']

// ── Helper: leading empty cells so Monday = col 0 ──────────────

function leadingBlanks(year: number, month: number): number {
  const first = startOfMonth(new Date(year, month - 1))
  const dow = getDay(first)
  return dow === 0 ? 6 : dow - 1
}

// ── Component ───────────────────────────────────────────────────

export default function CalendarPage() {
  const addToast = useUIStore((s) => s.addToast)
  const [currentDate, setCurrentDate] = useState(new Date())
  const [data, setData] = useState<CalendarMonth | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Modal state
  const [selectedDay, setSelectedDay] = useState<CalendarDay | null>(null)
  const [formStart, setFormStart] = useState('09:00')
  const [formEnd, setFormEnd] = useState('12:00')
  const [formWorkers, setFormWorkers] = useState(2)
  const [formNotes, setFormNotes] = useState('')
  const [cancelReason, setCancelReason] = useState('')
  const [saving, setSaving] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [showCancelForm, setShowCancelForm] = useState(false)
  const [showMoveForm, setShowMoveForm] = useState(false)
  const [moveToDate, setMoveToDate] = useState('')
  const [nextActivity, setNextActivity] = useState<{
    date: string
    type: 'planned' | 'scheduled'
    start_time: string | null
    end_time: string | null
  } | null>(null)

  const year = currentDate.getFullYear()
  const month = currentDate.getMonth() + 1

  const monthLabel = capitalizeFirst(format(currentDate, 'MMMM yyyy', { locale: pt }))

  // ── Fetch ───────────────────────────────────────────────────

  const fetchCalendar = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [calRes, upcomingRes] = await Promise.all([
        fetch(`/api/calendar/${year}/${month}`),
        fetch('/api/calendar/upcoming'),
      ])
      if (!calRes.ok) throw new Error('Erro ao carregar calendário')
      const json: CalendarMonth = await calRes.json()
      setData(json)
      if (upcomingRes.ok) {
        const upcoming = await upcomingRes.json()
        setNextActivity(upcoming)
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro desconhecido')
    } finally {
      setLoading(false)
    }
  }, [year, month])

  useEffect(() => {
    fetchCalendar()
  }, [fetchCalendar])

  // ── Navigation ──────────────────────────────────────────────

  const goToPrev = () => setCurrentDate((d) => subMonths(d, 1))
  const goToNext = () => setCurrentDate((d) => addMonths(d, 1))
  const goToToday = () => setCurrentDate(new Date())

  // ── Modal helpers ───────────────────────────────────────────

  function openDay(day: CalendarDay) {
    setSelectedDay(day)
    setConfirmDelete(false)
    setShowCancelForm(false)
    setShowMoveForm(false)
    setMoveToDate('')
    setCancelReason('')
    if (day.session) {
      setFormStart(day.session.start_time)
      setFormEnd(day.session.end_time)
      setFormWorkers(day.session.worker_count || 2)
      setFormNotes(day.session.notes || '')
    } else {
      setFormStart(day.scheduledStartTime || '09:00')
      setFormEnd(day.scheduledEndTime || '12:00')
      setFormWorkers(2)
      setFormNotes('')
    }
  }

  function closeModal() {
    setSelectedDay(null)
    setConfirmDelete(false)
    setShowCancelForm(false)
    setShowMoveForm(false)
  }

  // ── Actions ─────────────────────────────────────────────────

  async function handleSaveSession() {
    if (!selectedDay) return
    setSaving(true)
    try {
      if (selectedDay.session) {
        await apiPut(`/sessions/${selectedDay.session.id}`, {
          date: selectedDay.date,
          start_time: formStart,
          end_time: formEnd,
          worker_count: formWorkers,
          notes: formNotes || null,
        })
        addToast('Sessão atualizada', 'success')
      } else {
        await apiPost('/sessions', {
          date: selectedDay.date,
          start_time: formStart,
          end_time: formEnd,
          worker_count: formWorkers,
          notes: formNotes || null,
        })
        addToast('Sessão registada', 'success')
      }
      closeModal()
      fetchCalendar()
    } catch {
      addToast('Erro ao guardar sessão', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function handleDeleteSession() {
    if (!selectedDay?.session) return
    setSaving(true)
    try {
      await apiDelete(`/sessions/${selectedDay.session.id}`)
      addToast('Sessão eliminada', 'success')
      closeModal()
      fetchCalendar()
    } catch {
      addToast('Erro ao eliminar sessão', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function handleCancelDay() {
    if (!selectedDay) return
    setSaving(true)
    try {
      await apiPost('/schedule/exceptions', {
        date: selectedDay.date,
        type: 'cancelled',
        reason: cancelReason || null,
      })
      addToast('Dia cancelado', 'success')
      closeModal()
      fetchCalendar()
    } catch {
      addToast('Erro ao cancelar dia', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function handleMoveDay() {
    if (!selectedDay || !moveToDate || moveToDate === selectedDay.date) return
    setSaving(true)
    try {
      await apiPost('/schedule/exceptions', {
        date: selectedDay.date,
        type: 'moved',
        moved_to_date: moveToDate,
        reason: cancelReason || null,
      })
      addToast('Dia movido', 'success')
      closeModal()
      fetchCalendar()
    } catch {
      addToast('Erro ao mover dia', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function handleReactivateDay() {
    if (!selectedDay?.exceptionId) return
    setSaving(true)
    try {
      await apiDelete(`/schedule/exceptions/${selectedDay.exceptionId}`)
      addToast('Dia reativado', 'success')
      closeModal()
      fetchCalendar()
    } catch {
      addToast('Erro ao reativar dia', 'error')
    } finally {
      setSaving(false)
    }
  }

  // nextActivity comes from /api/calendar/upcoming (cross-month aware)

  // ── Grid ────────────────────────────────────────────────────

  const blanks = data ? leadingBlanks(year, month) : 0
  const trailingBlanks = data ? (7 - ((blanks + data.days.length) % 7)) % 7 : 0

  // ── Render ──────────────────────────────────────────────────

  return (
    <div>
      {/* Editorial Header */}
      <div className="mb-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <span className="text-primary font-bold tracking-widest uppercase text-xs mb-2 block">
            Agenda Mensal
          </span>
          <h2 className="font-headline text-4xl md:text-5xl text-on-surface font-semibold tracking-tight">
            {monthLabel}
          </h2>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            onClick={goToPrev}
            className="flex items-center gap-2 px-4 py-3 bg-surface-container-high text-on-surface-variant rounded-lg font-semibold hover:opacity-80 transition-opacity active:scale-95 duration-150"
          >
            <Icon name="chevron_left" size={20} />
          </button>
          <button
            onClick={goToToday}
            className="flex items-center gap-2 px-5 py-3 bg-surface-container-high text-primary rounded-lg font-semibold hover:opacity-80 transition-opacity active:scale-95 duration-150"
          >
            <span>Hoje</span>
          </button>
          <button
            onClick={goToNext}
            className="flex items-center gap-2 px-4 py-3 bg-surface-container-high text-on-surface-variant rounded-lg font-semibold hover:opacity-80 transition-opacity active:scale-95 duration-150"
          >
            <Icon name="chevron_right" size={20} />
          </button>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-6 mb-8 p-4 bg-surface-container-low rounded-xl">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-primary" />
          <span className="text-xs font-medium text-on-surface-variant uppercase tracking-wider">Concluído</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full border-2 border-dashed border-primary" />
          <span className="text-xs font-medium text-on-surface-variant uppercase tracking-wider">Planeado</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-tertiary" />
          <span className="text-xs font-medium text-on-surface-variant uppercase tracking-wider">Cancelado</span>
        </div>
        <div className="flex items-center gap-2">
          <Icon name="payments" size={16} className="text-primary" />
          <span className="text-xs font-medium text-on-surface-variant uppercase tracking-wider">Dia de Pagamento</span>
        </div>
      </div>

      {/* Hint */}
      <p className="flex items-center gap-2 text-sm text-on-surface-variant mb-8 -mt-4">
        <Icon name="touch_app" size={16} className="text-primary shrink-0" />
        Toque num dia para registar, planear ou cancelar uma sessão.
      </p>

      {/* Loading / Error */}
      {loading && (
        <div className="flex items-center justify-center py-16">
          <Icon name="hourglass_empty" className="text-outline-variant animate-spin" size={32} />
        </div>
      )}

      {error && (
        <div className="bg-error-container text-on-error-container rounded-xl p-6 mb-6 text-center">
          <p className="font-body">{error}</p>
          <button onClick={fetchCalendar} className="mt-2 underline text-sm">Tentar novamente</button>
        </div>
      )}

      {/* Calendar Grid */}
      {data && !loading && (
        <div className="rounded-xl shadow-[0_8px_32px_rgba(28,43,35,0.04)] bg-surface-container-lowest p-1">
          <div className="grid grid-cols-7">
            {WEEKDAY_HEADERS.map((name, i) => (
              <div
                key={name}
                className={`py-4 text-center text-xs font-bold uppercase tracking-widest ${i >= 5 ? 'text-tertiary' : 'text-outline'}`}
              >
                {name}
              </div>
            ))}

            {Array.from({ length: blanks }).map((_, i) => (
              <div key={`blank-start-${i}`} className="aspect-square p-1.5 sm:p-3 bg-surface opacity-30" />
            ))}

            {data.days.map((day) => (
              <DayCell key={day.date} day={day} onClick={() => openDay(day)} todayStr={format(new Date(), 'yyyy-MM-dd')} />
            ))}

            {Array.from({ length: trailingBlanks }).map((_, i) => (
              <div key={`blank-end-${i}`} className="aspect-square p-1.5 sm:p-3 bg-surface opacity-30" />
            ))}
          </div>
        </div>
      )}

      {/* Bottom bento section */}
      {data && !loading && (
        <section className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 bg-surface-container-high p-8 rounded-2xl flex flex-col justify-between">
            <div>
              <h3 className="font-headline text-2xl text-on-surface mb-4">Próxima Atividade</h3>
              {nextActivity ? (
                <p className="text-on-surface-variant max-w-md">
                  {nextActivity.type === 'planned' ? 'Sessão planeada para ' : 'Sessão agendada para '}
                  {capitalizeFirst(format(new Date(nextActivity.date + 'T12:00:00'), "EEEE, d 'de' MMMM", { locale: pt }))}.
                  {nextActivity.start_time && nextActivity.end_time && (
                    <span> Das {nextActivity.start_time} às {nextActivity.end_time}.</span>
                  )}
                </p>
              ) : (
                <p className="text-on-surface-variant max-w-md">Não há atividades futuras agendadas.</p>
              )}
            </div>
            {nextActivity && (
              <div className="mt-8 flex items-center gap-4">
                <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center text-primary">
                  <Icon name={nextActivity.type === 'planned' ? 'event' : 'cleaning_services'} size={24} />
                </div>
                <div>
                  <div className="text-sm font-bold text-on-surface">
                    {nextActivity.type === 'planned' ? 'Sessão Planeada' : 'Sessão Agendada'}
                  </div>
                  <div className="text-xs text-on-surface-variant uppercase tracking-tighter">
                    {format(new Date(nextActivity.date + 'T12:00:00'), 'dd/MM/yyyy', { locale: pt })}
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="bg-primary p-8 rounded-2xl text-on-primary flex flex-col justify-between relative overflow-hidden">
            <div className="relative z-10">
              <h3 className="font-headline text-2xl mb-2">Resumo Financeiro</h3>
              <div className="text-4xl font-bold mt-4 tracking-tighter">{formatCurrency(data.summary.amountAccrued)}</div>
              <p className="text-primary-fixed text-xs mt-1 uppercase tracking-widest font-medium">Total Acumulado</p>
            </div>
            <div className="relative z-10 mt-4 text-sm text-primary-fixed">
              {data.summary.hoursLogged.toFixed(1)}h registadas de {data.summary.hoursExpected.toFixed(1)}h previstas
            </div>
            <div className="absolute -right-4 -bottom-4 opacity-10">
              <Icon name="account_balance_wallet" size={120} />
            </div>
          </div>
        </section>
      )}

      {/* ── Day Modal (bottom sheet) ─────────────────────────── */}
      {selectedDay && (
        <DayModal
          day={selectedDay}
          isFuture={selectedDay.date > format(new Date(), 'yyyy-MM-dd')}
          formStart={formStart}
          formEnd={formEnd}
          formWorkers={formWorkers}
          formNotes={formNotes}
          cancelReason={cancelReason}
          moveToDate={moveToDate}
          saving={saving}
          confirmDelete={confirmDelete}
          showCancelForm={showCancelForm}
          showMoveForm={showMoveForm}
          onFormStartChange={setFormStart}
          onFormEndChange={setFormEnd}
          onFormWorkersChange={setFormWorkers}
          onFormNotesChange={setFormNotes}
          onCancelReasonChange={setCancelReason}
          onMoveToDateChange={setMoveToDate}
          onSaveSession={handleSaveSession}
          onDeleteSession={handleDeleteSession}
          onCancelDay={handleCancelDay}
          onMoveDay={handleMoveDay}
          onReactivateDay={handleReactivateDay}
          onConfirmDeleteToggle={() => setConfirmDelete((v) => !v)}
          onShowCancelFormToggle={() => setShowCancelForm((v) => !v)}
          onShowMoveFormToggle={() => setShowMoveForm((v) => !v)}
          onClose={closeModal}
        />
      )}
    </div>
  )
}

// ── DayCell sub-component ───────────────────────────────────────

function DayCell({ day, onClick, todayStr }: { day: CalendarDay; onClick: () => void; todayStr: string }) {
  const dayNum = parseInt(day.date.split('-')[2], 10)
  const isFuture = day.date > todayStr

  const baseClick = "cursor-pointer"

  if (day.isToday) {
    return (
      <div
        onClick={onClick}
        className={`aspect-square p-1.5 sm:p-3 bg-primary text-on-primary rounded-lg relative overflow-hidden transition-colors hover:brightness-95 active:scale-95 ${baseClick}`}
      >
        <span className="text-sm font-bold">{dayNum}</span>
        {day.isLogged && day.session && (
          <div className="mt-1 text-[10px] leading-tight hidden sm:block font-semibold uppercase opacity-80">{formatDuration(day.session.duration_minutes)}</div>
        )}
        {day.isScheduled && !day.isLogged && (
          <div className="mt-1 text-[10px] leading-tight hidden sm:block font-semibold uppercase opacity-80">Agendado</div>
        )}
      </div>
    )
  }

  if (day.isPaymentDay) {
    return (
      <div
        onClick={onClick}
        className={`aspect-square p-1.5 sm:p-3 bg-primary-fixed/30 border-2 border-primary transition-all hover:bg-primary-fixed/50 relative overflow-hidden ${baseClick}`}
      >
        <span className="text-sm font-bold text-primary">{dayNum}</span>
        <div className="mt-1 text-[10px] leading-tight hidden sm:block font-bold text-primary uppercase">Dia de Pagamento</div>
        <span className="absolute bottom-2 right-2 hidden sm:block"><Icon name="payments" size={20} className="text-primary" filled /></span>
      </div>
    )
  }

  if (day.isCancelled) {
    return (
      <div
        onClick={onClick}
        title={day.cancelReason || 'Cancelado'}
        className={`aspect-square p-1.5 sm:p-3 bg-tertiary/10 transition-colors hover:bg-tertiary/20 relative overflow-hidden ${baseClick}`}
      >
        <span className="text-sm font-bold text-tertiary">{dayNum}</span>
        {day.cancelReason && (
          <div className="mt-1 text-[10px] leading-tight hidden sm:block font-semibold text-tertiary uppercase truncate">{day.cancelReason}</div>
        )}
        <span className="absolute bottom-2 right-2 hidden sm:block"><Icon name="cancel" size={18} className="text-tertiary" filled /></span>
      </div>
    )
  }

  if (day.isLogged && day.session && isFuture) {
    // Sessão planeada (futuro)
    return (
      <div
        onClick={onClick}
        className={`aspect-square p-1.5 sm:p-3 bg-secondary/10 border-2 border-secondary/40 transition-colors hover:bg-secondary/20 relative overflow-hidden ${baseClick}`}
      >
        <span className="text-sm font-bold text-secondary">{dayNum}</span>
        <div className="mt-1 text-[10px] leading-tight hidden sm:block font-semibold text-secondary uppercase">Planeado</div>
        <span className="absolute bottom-2 right-2 hidden sm:block"><Icon name="event" size={18} className="text-secondary" filled /></span>
      </div>
    )
  }

  if (day.isLogged && day.session) {
    // Sessão registada (passado)
    return (
      <div
        onClick={onClick}
        className={`aspect-square p-1.5 sm:p-3 bg-primary/10 transition-colors hover:bg-primary/20 relative overflow-hidden ${baseClick}`}
      >
        <span className="text-sm font-bold text-primary">{dayNum}</span>
        <div className="mt-1 text-[10px] leading-tight hidden sm:block font-semibold text-primary uppercase">{formatDuration(day.session.duration_minutes)}</div>
        <span className="absolute bottom-2 right-2 hidden sm:block"><Icon name="check_circle" size={18} className="text-primary" filled /></span>
      </div>
    )
  }

  if (day.isScheduled) {
    return (
      <div
        onClick={onClick}
        className={`aspect-square p-1.5 sm:p-3 bg-surface-container-lowest border-2 border-dashed border-primary/20 transition-colors hover:bg-primary/5 relative ${baseClick}`}
      >
        <span className="text-sm font-bold text-outline">{dayNum}</span>
        {day.isExtra && (
          <div className="mt-1 text-[10px] leading-tight hidden sm:block font-semibold text-outline-variant uppercase">Extra</div>
        )}
      </div>
    )
  }

  if (day.isHoliday) {
    return (
      <div
        onClick={onClick}
        title={day.holidayName || 'Feriado'}
        className={`aspect-square p-1.5 sm:p-3 bg-tertiary-fixed/20 relative hover:bg-tertiary-fixed/30 transition-colors ${baseClick}`}
      >
        <span className="text-sm font-bold text-tertiary">{dayNum}</span>
        {day.holidayName && (
          <div className="mt-1 text-[10px] leading-tight hidden sm:block font-semibold text-tertiary/70 uppercase truncate">{day.holidayName}</div>
        )}
      </div>
    )
  }

  if (day.isWeekend) {
    return (
      <div
        onClick={onClick}
        className={`aspect-square p-1.5 sm:p-3 bg-surface-container-low hover:bg-surface-container transition-colors ${baseClick}`}
      >
        <span className="text-sm font-bold text-outline/40">{dayNum}</span>
      </div>
    )
  }

  return (
    <div
      onClick={onClick}
      className={`aspect-square p-1.5 sm:p-3 hover:bg-surface-container-low transition-colors ${baseClick}`}
    >
      <span className="text-sm font-bold text-outline">{dayNum}</span>
    </div>
  )
}

// ── DayModal sub-component ──────────────────────────────────────

interface DayModalProps {
  day: CalendarDay
  isFuture: boolean
  formStart: string
  formEnd: string
  formWorkers: number
  formNotes: string
  cancelReason: string
  moveToDate: string
  saving: boolean
  confirmDelete: boolean
  showCancelForm: boolean
  showMoveForm: boolean
  onFormStartChange: (v: string) => void
  onFormEndChange: (v: string) => void
  onFormWorkersChange: (v: number) => void
  onFormNotesChange: (v: string) => void
  onCancelReasonChange: (v: string) => void
  onMoveToDateChange: (v: string) => void
  onSaveSession: () => void
  onDeleteSession: () => void
  onCancelDay: () => void
  onMoveDay: () => void
  onReactivateDay: () => void
  onConfirmDeleteToggle: () => void
  onShowCancelFormToggle: () => void
  onShowMoveFormToggle: () => void
  onClose: () => void
}

function DayModal({
  day,
  isFuture,
  formStart,
  formEnd,
  formWorkers,
  formNotes,
  cancelReason,
  moveToDate,
  saving,
  confirmDelete,
  showCancelForm,
  showMoveForm,
  onFormStartChange,
  onFormEndChange,
  onFormWorkersChange,
  onFormNotesChange,
  onCancelReasonChange,
  onMoveToDateChange,
  onSaveSession,
  onDeleteSession,
  onCancelDay,
  onMoveDay,
  onReactivateDay,
  onConfirmDeleteToggle,
  onShowCancelFormToggle,
  onShowMoveFormToggle,
  onClose,
}: DayModalProps) {
  const dateLabel = capitalizeFirst(
    format(new Date(day.date + 'T12:00:00'), "EEEE, d 'de' MMMM", { locale: pt })
  )

  // For future unlogged days, use "Planear" language
  const isPlanMode = isFuture && !day.isLogged
  const isPlanned = isFuture && day.isLogged  // sessão já planeada no futuro

  let title = ''
  if (day.isLogged && isPlanned) title = 'Sessão planeada'
  else if (day.isLogged) title = 'Editar sessão'
  else if (day.isCancelled) title = 'Dia cancelado'
  else if (day.isScheduled) title = isPlanMode ? 'Planear sessão' : 'Sessão agendada'
  else title = isPlanMode ? 'Planear sessão' : 'Registar sessão'

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/40 z-40 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Sheet */}
      <div className="fixed bottom-0 left-0 right-0 z-50 bg-surface rounded-t-2xl shadow-2xl max-h-[85vh] overflow-y-auto">
        {/* Drag handle */}
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 rounded-full bg-outline-variant" />
        </div>

        <div className="px-6 pb-8 pt-2">
          {/* Header */}
          <div className="flex items-start justify-between mb-6">
            <div>
              <h2 className="font-headline text-xl font-bold text-on-surface">{title}</h2>
              <p className="text-sm text-on-surface-variant mt-0.5">{dateLabel}</p>
            </div>
            <button
              onClick={onClose}
              className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-surface-container transition-colors"
            >
              <Icon name="close" size={20} className="text-on-surface-variant" />
            </button>
          </div>

          {/* ── Cancelled day ── */}
          {day.isCancelled && (
            <div className="space-y-4">
              <div className="bg-tertiary/10 rounded-xl p-4 flex items-start gap-3">
                <Icon name="cancel" size={20} className="text-tertiary mt-0.5" filled />
                <div>
                  <p className="text-sm font-semibold text-tertiary">Dia cancelado</p>
                  {day.cancelReason && (
                    <p className="text-sm text-on-surface-variant mt-1">{day.cancelReason}</p>
                  )}
                </div>
              </div>
              <button
                onClick={onReactivateDay}
                disabled={saving}
                className="w-full py-3 rounded-xl bg-primary text-on-primary font-semibold hover:opacity-90 disabled:opacity-50 transition-opacity"
              >
                {saving ? 'A processar...' : 'Reativar dia'}
              </button>
            </div>
          )}

          {/* ── Session form (logged or scheduled or empty) ── */}
          {!day.isCancelled && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-label font-medium text-on-surface-variant uppercase tracking-wider mb-1.5 block">
                    Entrada
                  </label>
                  <input
                    type="time"
                    value={formStart}
                    onChange={(e) => onFormStartChange(e.target.value)}
                    className="w-full bg-surface-container rounded-lg px-4 py-3 text-on-surface border border-border-subtle focus:ring-2 focus:ring-primary/40 focus:border-transparent outline-none font-body text-base"
                  />
                </div>
                <div>
                  <label className="text-xs font-label font-medium text-on-surface-variant uppercase tracking-wider mb-1.5 block">
                    Saída
                  </label>
                  <input
                    type="time"
                    value={formEnd}
                    onChange={(e) => onFormEndChange(e.target.value)}
                    className="w-full bg-surface-container rounded-lg px-4 py-3 text-on-surface border border-border-subtle focus:ring-2 focus:ring-primary/40 focus:border-transparent outline-none font-body text-base"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-label font-medium text-on-surface-variant uppercase tracking-wider mb-1.5 block">
                  Nº de trabalhadores
                </label>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onFormWorkersChange(Math.max(1, formWorkers - 1))}
                    disabled={formWorkers <= 1}
                    aria-label="Menos um trabalhador"
                    className="w-11 h-11 rounded-lg bg-surface-container text-on-surface-variant flex items-center justify-center border border-border-subtle hover:bg-surface-container-high disabled:opacity-40 transition-colors"
                  >
                    <Icon name="remove" size={20} />
                  </button>
                  <span className="text-xl font-semibold text-on-surface w-8 text-center tabular-nums">
                    {formWorkers}
                  </span>
                  <button
                    type="button"
                    onClick={() => onFormWorkersChange(Math.min(10, formWorkers + 1))}
                    disabled={formWorkers >= 10}
                    aria-label="Mais um trabalhador"
                    className="w-11 h-11 rounded-lg bg-surface-container text-on-surface-variant flex items-center justify-center border border-border-subtle hover:bg-surface-container-high disabled:opacity-40 transition-colors"
                  >
                    <Icon name="add" size={20} />
                  </button>
                  <span className="text-sm text-on-surface-variant ml-1">
                    {formWorkers === 1 ? 'pessoa' : 'pessoas'}
                  </span>
                </div>
              </div>

              <div>
                <label className="text-xs font-label font-medium text-on-surface-variant uppercase tracking-wider mb-1.5 block">
                  Notas (opcional)
                </label>
                <input
                  type="text"
                  value={formNotes}
                  onChange={(e) => onFormNotesChange(e.target.value)}
                  placeholder="ex: chegou mais tarde..."
                  className="w-full bg-surface-container rounded-lg px-4 py-3 text-on-surface border border-border-subtle focus:ring-2 focus:ring-primary/40 focus:border-transparent outline-none font-body text-base placeholder:text-muted/60"
                />
              </div>

              <button
                onClick={onSaveSession}
                disabled={saving}
                className="w-full py-3 rounded-xl bg-primary text-on-primary font-semibold hover:opacity-90 disabled:opacity-50 transition-opacity flex items-center justify-center gap-2"
              >
                <Icon name={day.isLogged ? 'save' : isPlanMode ? 'event' : 'add'} size={20} />
                {saving
                  ? 'A guardar...'
                  : day.isLogged
                  ? 'Guardar alterações'
                  : isPlanMode
                  ? 'Planear sessão'
                  : 'Registar sessão'}

              </button>

              {/* Delete existing session */}
              {day.isLogged && (
                <div>
                  {!confirmDelete ? (
                    <button
                      onClick={onConfirmDeleteToggle}
                      className="w-full py-3 rounded-xl border border-error/30 text-error font-semibold hover:bg-error/5 transition-colors text-sm"
                    >
                      Eliminar sessão
                    </button>
                  ) : (
                    <div className="bg-error/10 rounded-xl p-4 space-y-3">
                      <p className="text-sm font-semibold text-error text-center">Confirmar eliminação?</p>
                      <div className="flex gap-3">
                        <button
                          onClick={onConfirmDeleteToggle}
                          className="flex-1 py-2.5 rounded-lg bg-surface-container text-on-surface font-medium text-sm"
                        >
                          Cancelar
                        </button>
                        <button
                          onClick={onDeleteSession}
                          disabled={saving}
                          className="flex-1 py-2.5 rounded-lg bg-error text-on-error font-semibold text-sm disabled:opacity-50"
                        >
                          {saving ? '...' : 'Eliminar'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Move scheduled day */}
              {day.isScheduled && !day.isLogged && (
                <div>
                  {!showMoveForm ? (
                    <button
                      onClick={onShowMoveFormToggle}
                      className="w-full py-3 rounded-xl border border-secondary/40 text-secondary font-semibold hover:bg-secondary/5 transition-colors text-sm"
                    >
                      Mover para outro dia
                    </button>
                  ) : (
                    <div className="bg-secondary/10 rounded-xl p-4 space-y-3">
                      <label className="text-xs font-label font-medium text-on-surface-variant uppercase tracking-wider block">
                        Nova data
                      </label>
                      <input
                        type="date"
                        value={moveToDate}
                        min={format(new Date(), 'yyyy-MM-dd')}
                        onChange={(e) => onMoveToDateChange(e.target.value)}
                        className="w-full bg-surface rounded-lg px-4 py-2.5 text-on-surface border border-border-subtle focus:ring-2 focus:ring-secondary/40 outline-none font-body text-sm"
                      />
                      <input
                        type="text"
                        value={cancelReason}
                        onChange={(e) => onCancelReasonChange(e.target.value)}
                        placeholder="Motivo (opcional)"
                        className="w-full bg-surface rounded-lg px-4 py-2.5 text-on-surface border border-border-subtle focus:ring-2 focus:ring-secondary/40 outline-none font-body text-sm placeholder:text-muted/60"
                      />
                      <div className="flex gap-3">
                        <button
                          onClick={onShowMoveFormToggle}
                          className="flex-1 py-2.5 rounded-lg bg-surface-container text-on-surface font-medium text-sm"
                        >
                          Voltar
                        </button>
                        <button
                          onClick={onMoveDay}
                          disabled={saving || !moveToDate || moveToDate === day.date}
                          className="flex-1 py-2.5 rounded-lg bg-secondary text-on-secondary font-semibold text-sm disabled:opacity-50"
                        >
                          {saving ? '...' : 'Mover'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Cancel scheduled day */}
              {day.isScheduled && !day.isLogged && (
                <div>
                  {!showCancelForm ? (
                    <button
                      onClick={onShowCancelFormToggle}
                      className="w-full py-3 rounded-xl border border-tertiary/30 text-tertiary font-semibold hover:bg-tertiary/5 transition-colors text-sm"
                    >
                      Cancelar este dia
                    </button>
                  ) : (
                    <div className="bg-tertiary/10 rounded-xl p-4 space-y-3">
                      <input
                        type="text"
                        value={cancelReason}
                        onChange={(e) => onCancelReasonChange(e.target.value)}
                        placeholder="Motivo do cancelamento (opcional)"
                        className="w-full bg-surface rounded-lg px-4 py-2.5 text-on-surface border border-border-subtle focus:ring-2 focus:ring-tertiary/40 outline-none font-body text-sm placeholder:text-muted/60"
                      />
                      <div className="flex gap-3">
                        <button
                          onClick={onShowCancelFormToggle}
                          className="flex-1 py-2.5 rounded-lg bg-surface-container text-on-surface font-medium text-sm"
                        >
                          Voltar
                        </button>
                        <button
                          onClick={onCancelDay}
                          disabled={saving}
                          className="flex-1 py-2.5 rounded-lg bg-tertiary text-on-tertiary font-semibold text-sm disabled:opacity-50"
                        >
                          {saving ? '...' : 'Confirmar'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  )
}
