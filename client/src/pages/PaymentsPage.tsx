import { useState, useEffect, useCallback } from 'react'
import { format } from 'date-fns'
import { pt } from 'date-fns/locale/pt'
import Icon from '@/components/ui/Icon'
import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import ProgressBar from '@/components/ui/ProgressBar'
import Modal from '@/components/ui/Modal'
import { useUIStore } from '@/stores/ui.store'
import {
  capitalizeFirst,
  formatCurrency,
  formatDate,
  formatDuration,
} from '@/lib/formatters'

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

interface MonthlyPayment {
  id: number
  year: number
  month: number
  total_hours_minutes: number
  total_amount: number
  due_date: string
  status: 'pending' | 'paid'
  paid_date: string | null
  notes: string | null
}

interface CurrentPaymentResponse {
  payment: MonthlyPayment
  breakdown: {
    totalMinutes: number
    totalHours: number
    totalAmount: number
    sessionsCount: number
  }
}

interface MonthDetailResponse {
  payment: MonthlyPayment
  sessions: WorkSession[]
  breakdown: {
    totalMinutes: number
    totalHours: number
    totalAmount: number
    sessionsCount: number
    rates: { rate: number; effective_from: string }[]
  }
}

// ── Component ───────────────────────────────────────────────────

export default function PaymentsPage() {
  const addToast = useUIStore((s) => s.addToast)

  // Current month
  const [current, setCurrent] = useState<CurrentPaymentResponse | null>(null)
  const [loadingCurrent, setLoadingCurrent] = useState(true)

  // History
  const [history, setHistory] = useState<MonthlyPayment[]>([])
  const [loadingHistory, setLoadingHistory] = useState(true)

  // Expanded month detail cache
  const [monthDetails, setMonthDetails] = useState<Record<string, MonthDetailResponse>>({})
  const [loadingDetail, setLoadingDetail] = useState<string | null>(null)

  // Confirm modal
  const [showConfirm, setShowConfirm] = useState(false)
  const [markingPaid, setMarkingPaid] = useState(false)

  // ── Fetch current ──────────────────────────────────────────

  const fetchCurrent = useCallback(async () => {
    setLoadingCurrent(true)
    try {
      const res = await fetch('/api/payments/current')
      if (!res.ok) throw new Error()
      setCurrent(await res.json())
    } catch {
      addToast('Erro ao carregar pagamento atual', 'error')
    } finally {
      setLoadingCurrent(false)
    }
  }, [addToast])

  // ── Fetch history ──────────────────────────────────────────

  const fetchHistory = useCallback(async () => {
    setLoadingHistory(true)
    try {
      const res = await fetch('/api/payments/history')
      if (!res.ok) throw new Error()
      const all: MonthlyPayment[] = await res.json()
      // Exclude current month from history
      const now = new Date()
      setHistory(
        all.filter(
          (p) => !(p.year === now.getFullYear() && p.month === now.getMonth() + 1)
        )
      )
    } catch {
      addToast('Erro ao carregar histórico', 'error')
    } finally {
      setLoadingHistory(false)
    }
  }, [addToast])

  useEffect(() => {
    fetchCurrent()
    fetchHistory()
  }, [fetchCurrent, fetchHistory])

  // ── Fetch month detail (for expanded rows) ─────────────────

  const fetchMonthDetail = async (year: number, month: number) => {
    const key = `${year}-${month}`
    if (monthDetails[key]) return
    setLoadingDetail(key)
    try {
      const res = await fetch(`/api/payments/${year}/${month}`)
      if (!res.ok) throw new Error()
      const detail: MonthDetailResponse = await res.json()
      setMonthDetails((prev) => ({ ...prev, [key]: detail }))
    } catch {
      addToast('Erro ao carregar detalhe do mês', 'error')
    } finally {
      setLoadingDetail(null)
    }
  }

  // ── Mark as paid ───────────────────────────────────────────

  const handleMarkPaid = async () => {
    if (!current) return
    setMarkingPaid(true)
    try {
      const res = await fetch(
        `/api/payments/${current.payment.year}/${current.payment.month}/mark-paid`,
        { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: '{}' }
      )
      if (!res.ok) {
        const body = await res.json().catch(() => null)
        throw new Error(body?.error || 'Erro')
      }
      addToast('Pagamento marcado como pago', 'success')
      setShowConfirm(false)
      fetchCurrent()
      fetchHistory()
    } catch (err: unknown) {
      addToast(err instanceof Error ? err.message : 'Erro ao marcar pagamento', 'error')
    } finally {
      setMarkingPaid(false)
    }
  }

  // ── Progress of the month (percentage elapsed) ─────────────

  const now = new Date()
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
  const monthProgress = Math.round((now.getDate() / daysInMonth) * 100)

  // ── Average of paid months ─────────────────────────────────

  const paidMonths = history.filter((p) => p.status === 'paid')
  const monthlyAverage =
    paidMonths.length > 0
      ? paidMonths.reduce((sum, p) => sum + p.total_amount, 0) / paidMonths.length
      : 0

  // ── Next due date ──────────────────────────────────────────

  const nextDueDate = current?.payment.due_date

  // ── Format month name ──────────────────────────────────────

  const monthName = (year: number, month: number) =>
    capitalizeFirst(format(new Date(year, month - 1), 'MMMM yyyy', { locale: pt }))

  // ── Render ─────────────────────────────────────────────────

  return (
    <div>
      {/* Editorial Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <h2 className="font-headline text-4xl font-bold tracking-tight text-primary mb-2">
            Pagamentos
          </h2>
          <p className="text-on-surface-variant max-w-md">
            Gerencie os honorários da sua equipa de apoio domiciliário e visualize o histórico
            detalhado.
          </p>
        </div>
        <div className="flex items-center gap-2 text-primary font-semibold">
          <Icon name="calendar_today" filled size={20} />
          <span>{capitalizeFirst(format(now, 'MMMM yyyy', { locale: pt }))}</span>
        </div>
      </div>

      {/* Loading */}
      {loadingCurrent && (
        <div className="flex items-center justify-center py-16">
          <Icon name="hourglass_empty" className="text-outline-variant animate-spin" size={32} />
        </div>
      )}

      {/* Featured Current Month Card */}
      {current && !loadingCurrent && (
        <section className="mb-12">
          <div className="bg-surface-container-lowest rounded-xl p-8 shadow-[0_8px_32px_rgba(28,43,35,0.04)] relative overflow-hidden group">
            <div className="relative z-10 flex flex-col lg:flex-row gap-12">
              {/* Left: Info */}
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-6">
                  <Badge variant={current.payment.status === 'paid' ? 'paid' : 'pending'}>
                    {current.payment.status === 'paid' ? 'Pago' : 'Pendente'}
                  </Badge>
                  <span className="text-on-surface-variant text-sm">
                    Vencimento: {formatDate(current.payment.due_date)}
                  </span>
                </div>

                <div className="mb-8">
                  <p className="text-on-surface-variant text-sm font-medium mb-1">
                    Total acumulado este mês
                  </p>
                  <h3 className="font-headline text-5xl font-bold text-primary">
                    {formatCurrency(current.breakdown.totalAmount)}
                  </h3>
                  <div className="flex items-center gap-4 mt-2 text-sm text-on-surface-variant">
                    <span>{current.breakdown.sessionsCount} sessões estimadas</span>
                    <span className="w-1 h-1 rounded-full bg-outline-variant" />
                    <span>{current.breakdown.totalHours.toFixed(1)} horas</span>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="space-y-3">
                  <div className="flex justify-between text-sm font-semibold">
                    <span className="text-primary">Progresso do Período</span>
                    <span className="text-on-surface-variant">{monthProgress}% do mês decorrido</span>
                  </div>
                  <ProgressBar
                    percentage={monthProgress}
                    className="h-3"
                    color="bg-gradient-to-r from-primary to-primary-container"
                  />
                </div>
              </div>

              {/* Right: Actions */}
              <div className="lg:w-1/3 flex flex-col justify-center gap-4">
                {current.payment.status === 'pending' && (
                  <Button
                    variant="primary"
                    icon="check_circle"
                    fullWidth
                    onClick={() => setShowConfirm(true)}
                  >
                    Marcar como Pago
                  </Button>
                )}
                <Button
                  variant="secondary"
                  icon="download"
                  fullWidth
                  onClick={() => {
                    window.open(
                      `/api/payments/${current.payment.year}/${current.payment.month}/export-xlsx`,
                      '_blank'
                    )
                  }}
                >
                  Descarregar Resumo XLS
                </Button>
              </div>
            </div>

            {/* Decorative bg */}
            <div className="absolute -right-20 -bottom-20 w-64 h-64 bg-surface-container/30 rounded-full blur-3xl pointer-events-none transition-transform group-hover:scale-110" />
          </div>
        </section>
      )}

      {/* Historical List Section */}
      {!loadingHistory && history.length > 0 && (
        <section className="space-y-6">
          <h4 className="font-headline text-2xl font-semibold text-on-surface px-2">Histórico</h4>
          <div className="space-y-4">
            {history.map((payment) => {
              const key = `${payment.year}-${payment.month}`
              const detail = monthDetails[key]
              const isLoadingThis = loadingDetail === key

              return (
                <details
                  key={key}
                  className="group bg-surface-container-low rounded-xl overflow-hidden transition-all"
                  onToggle={(e) => {
                    if ((e.target as HTMLDetailsElement).open) {
                      fetchMonthDetail(payment.year, payment.month)
                    }
                  }}
                >
                  <summary className="flex items-center justify-between p-6 cursor-pointer list-none hover:bg-surface-container-high transition-colors [&::-webkit-details-marker]:hidden">
                    <div className="flex items-center gap-6">
                      <div className="w-12 h-12 rounded-lg bg-surface-container-lowest flex items-center justify-center text-primary">
                        <Icon
                          name={payment.status === 'paid' ? 'verified' : 'pending'}
                          filled
                          size={24}
                        />
                      </div>
                      <div>
                        <h5 className="font-bold text-on-surface">
                          {monthName(payment.year, payment.month)}
                        </h5>
                        <p className="text-sm text-on-surface-variant">
                          {payment.status === 'paid' && payment.paid_date
                            ? `Pago em ${formatDate(payment.paid_date)}`
                            : 'Pendente'}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-8">
                      <div className="text-right hidden sm:block">
                        <p className="font-bold text-on-surface">
                          {formatCurrency(payment.total_amount)}
                        </p>
                        <p className="text-xs text-on-surface-variant">
                          {formatDuration(payment.total_hours_minutes)} totais
                        </p>
                      </div>
                      <Badge variant={payment.status === 'paid' ? 'paid' : 'pending'}>
                        {payment.status === 'paid' ? 'Pago' : 'Pendente'}
                      </Badge>
                      <Icon
                        name="expand_more"
                        className="text-outline transition-transform group-open:rotate-180"
                        size={24}
                      />
                    </div>
                  </summary>

                  <div className="px-6 pb-6 pt-2">
                    <div className="border-t border-outline-variant/20 pt-4">
                      {isLoadingThis && (
                        <div className="flex justify-center py-8">
                          <Icon
                            name="hourglass_empty"
                            className="text-outline-variant animate-spin"
                            size={24}
                          />
                        </div>
                      )}

                      {detail && detail.sessions.length > 0 && (
                        <>
                          {/* Table header */}
                          <div className="grid grid-cols-4 text-xs font-bold text-on-surface-variant uppercase tracking-widest px-4 mb-2">
                            <span>Data</span>
                            <span>Duração</span>
                            <span>Tipo</span>
                            <span className="text-right">Valor</span>
                          </div>
                          <div className="space-y-2">
                            {detail.sessions.map((session) => {
                              const rate =
                                detail.breakdown.rates.length > 0
                                  ? detail.breakdown.rates[detail.breakdown.rates.length - 1].rate
                                  : 0
                              const workers = session.worker_count || 1
                              const sessionValue = (session.duration_minutes * workers / 60) * rate

                              return (
                                <div
                                  key={session.id}
                                  className="grid grid-cols-4 items-center bg-surface-container-lowest p-4 rounded-lg text-sm"
                                >
                                  <span className="font-medium">
                                    {capitalizeFirst(
                                      format(new Date(session.date + 'T12:00:00'), 'd MMM', {
                                        locale: pt,
                                      })
                                    )}
                                  </span>
                                  <span>
                                    {formatDuration(session.duration_minutes)}
                                    {workers > 1 ? ` ×${workers}` : ''}
                                  </span>
                                  <span className="text-on-surface-variant">
                                    {session.notes || 'Sessão'}
                                  </span>
                                  <span className="text-right font-bold text-primary">
                                    {formatCurrency(sessionValue)}
                                  </span>
                                </div>
                              )
                            })}
                          </div>
                        </>
                      )}

                      {detail && detail.sessions.length === 0 && (
                        <p className="text-center py-8 text-on-surface-variant text-sm italic">
                          Sem sessões registadas neste mês.
                        </p>
                      )}

                      {detail && detail.sessions.length > 0 && (
                        <div className="mt-4 flex justify-end">
                          <Button
                            variant="secondary"
                            icon="download"
                            onClick={() => {
                              window.open(
                                `/api/payments/${payment.year}/${payment.month}/export-xlsx`,
                                '_blank'
                              )
                            }}
                          >
                            Descarregar XLS
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                </details>
              )
            })}
          </div>
        </section>
      )}

      {/* Insights Bento Grid */}
      <section className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Average */}
        <div className="bg-primary-container text-on-primary-container p-6 rounded-xl flex items-center gap-6">
          <div className="w-16 h-16 rounded-full bg-white/20 flex items-center justify-center shrink-0">
            <Icon name="insights" size={32} />
          </div>
          <div>
            <h6 className="font-bold text-lg mb-1">Média Mensal</h6>
            <p className="text-3xl font-headline font-bold">
              {paidMonths.length > 0 ? formatCurrency(monthlyAverage) : '—'}
            </p>
            <p className="text-sm opacity-80">
              {paidMonths.length > 0
                ? `Baseado nos últimos ${paidMonths.length} meses`
                : 'Sem dados suficientes'}
            </p>
          </div>
        </div>

        {/* Next due date */}
        <div className="bg-tertiary-container text-on-tertiary-container p-6 rounded-xl flex items-center gap-6">
          <div className="w-16 h-16 rounded-full bg-white/20 flex items-center justify-center shrink-0">
            <Icon name="account_balance_wallet" filled size={32} />
          </div>
          <div>
            <h6 className="font-bold text-lg mb-1">Próximo Vencimento</h6>
            <p className="text-3xl font-headline font-bold">
              {nextDueDate
                ? capitalizeFirst(
                    format(new Date(nextDueDate + 'T12:00:00'), 'd MMM', { locale: pt })
                  )
                : '—'}
            </p>
            <p className="text-sm opacity-80">
              {nextDueDate
                ? capitalizeFirst(
                    format(new Date(nextDueDate + 'T12:00:00'), 'EEEE', { locale: pt })
                  )
                : 'Data não disponível'}
            </p>
          </div>
        </div>
      </section>

      {/* Confirmation Modal */}
      <Modal
        open={showConfirm}
        onClose={() => setShowConfirm(false)}
        onConfirm={handleMarkPaid}
        title="Confirmar Pagamento"
        message={
          current
            ? `Deseja marcar o pagamento de ${formatCurrency(current.breakdown.totalAmount)} como pago?`
            : ''
        }
        confirmText={markingPaid ? 'A processar...' : 'Confirmar Pagamento'}
        cancelText="Cancelar"
      />
    </div>
  )
}
