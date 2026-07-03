import { useEffect, useState, useCallback } from 'react'
import Card from '@/components/ui/Card'
import Icon from '@/components/ui/Icon'
import PeopleSelector from '@/components/PeopleSelector'
import { useUIStore } from '@/stores/ui.store'
import {
  getOpenSession,
  createSession,
  checkoutSession,
  type Session,
} from '@/api/sessions'
import { getSummary, type MonthSummary } from '@/api/summary'
import { formatCurrency } from '@/lib/formatters'
import {
  nowDatetimeLocalValue,
  parseDatetimeLocal,
  formatTimeShort,
  formatDuration,
} from '@/lib/time'
import { durationMinutes } from '@/lib/calc'

export default function PrincipalPage() {
  const addToast = useUIStore((s) => s.addToast)
  const [open, setOpen] = useState<Session | null>(null)
  const [summary, setSummary] = useState<MonthSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [now, setNow] = useState(() => Date.now())

  // Nova visita
  const [people, setPeople] = useState(1)
  const [checkIn, setCheckIn] = useState(nowDatetimeLocalValue())
  const [checkInEdited, setCheckInEdited] = useState(false)

  // Saída
  const [checkOut, setCheckOut] = useState(nowDatetimeLocalValue())
  const [checkOutEdited, setCheckOutEdited] = useState(false)

  const refresh = useCallback(async () => {
    const [o, s] = await Promise.all([getOpenSession(), getSummary()])
    setOpen(o)
    setSummary(s)
    setLoading(false)
  }, [])

  useEffect(() => {
    refresh().catch(() => setLoading(false))
  }, [refresh])

  // Tick para a duração a correr e para manter os defaults "agora" frescos.
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30000)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    if (!checkInEdited && !open) setCheckIn(nowDatetimeLocalValue())
    if (!checkOutEdited && open) setCheckOut(nowDatetimeLocalValue())
  }, [now, checkInEdited, checkOutEdited, open])

  async function handleArrive() {
    setBusy(true)
    try {
      const iso = checkInEdited ? parseDatetimeLocal(checkIn).toISOString() : new Date().toISOString()
      await createSession({ check_in: iso, num_people: people })
      addToast('Visita iniciada', 'success')
      setPeople(1)
      setCheckInEdited(false)
      await refresh()
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Erro', 'error')
    } finally {
      setBusy(false)
    }
  }

  async function handleLeave() {
    if (!open) return
    setBusy(true)
    try {
      const iso = checkOutEdited ? parseDatetimeLocal(checkOut).toISOString() : new Date().toISOString()
      await checkoutSession(open.id, iso)
      addToast('Visita fechada', 'success')
      setCheckOutEdited(false)
      await refresh()
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Erro', 'error')
    } finally {
      setBusy(false)
    }
  }

  const inputClass =
    'w-full bg-surface-card rounded-lg px-4 py-3 text-on-surface border border-border-subtle focus:ring-2 focus:ring-primary/40 focus:border-transparent outline-none font-body text-base'

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Icon name="progress_activity" className="animate-spin text-primary" size={36} />
      </div>
    )
  }

  const runningMinutes = open ? durationMinutes(open.check_in, new Date(now).toISOString()) : 0

  return (
    <div className="flex flex-col gap-5">
      {/* Resumo do mês */}
      {summary && (
        <Card className="bg-gradient-to-br from-primary to-primary-container text-on-primary">
          <p className="font-label text-sm font-medium opacity-90">Este mês</p>
          <div className="flex items-end justify-between mt-1">
            <div>
              <p className="font-headline text-3xl font-semibold">{formatCurrency(summary.amount)}</p>
              <p className="font-body text-sm opacity-90 mt-0.5">
                {summary.person_hours.toFixed(1).replace('.', ',')} horas-pessoa · {summary.session_count} visitas
              </p>
            </div>
            <Icon name="cleaning_services" size={40} className="opacity-80" />
          </div>
        </Card>
      )}

      {/* Estado da visita */}
      {open ? (
        <Card>
          <div className="flex items-center gap-2 mb-4">
            <span className="w-2.5 h-2.5 rounded-full bg-primary animate-pulse" />
            <p className="font-label text-sm font-semibold text-primary">Visita em curso</p>
          </div>

          <div className="grid grid-cols-3 gap-3 mb-5 text-center">
            <div>
              <p className="font-headline text-xl font-semibold text-on-surface">
                {formatTimeShort(open.check_in)}
              </p>
              <p className="font-body text-xs text-muted mt-0.5">Entrada</p>
            </div>
            <div>
              <p className="font-headline text-xl font-semibold text-on-surface">{open.num_people}</p>
              <p className="font-body text-xs text-muted mt-0.5">
                {open.num_people === 1 ? 'pessoa' : 'pessoas'}
              </p>
            </div>
            <div>
              <p className="font-headline text-xl font-semibold text-on-surface">
                {formatDuration(runningMinutes)}
              </p>
              <p className="font-body text-xs text-muted mt-0.5">Duração</p>
            </div>
          </div>

          <div className="flex flex-col gap-1.5 mb-4">
            <label className="text-sm font-label font-medium text-on-surface-variant">Hora de saída</label>
            <input
              type="datetime-local"
              value={checkOut}
              onChange={(e) => {
                setCheckOut(e.target.value)
                setCheckOutEdited(true)
              }}
              className={inputClass}
            />
          </div>

          <button
            onClick={handleLeave}
            disabled={busy}
            className="w-full min-h-[64px] rounded-2xl bg-gradient-to-br from-tertiary to-tertiary-container text-on-tertiary font-label text-lg font-bold shadow-sm active:scale-[0.98] transition-all disabled:opacity-50 flex items-center justify-center gap-2"
          >
            <Icon name="logout" size={24} />
            Saíram
          </button>
        </Card>
      ) : (
        <Card>
          <p className="font-label text-sm font-semibold text-on-surface-variant mb-3">
            Quantas pessoas vieram?
          </p>
          <div className="mb-5">
            <PeopleSelector value={people} onChange={setPeople} />
          </div>

          <div className="flex flex-col gap-1.5 mb-5">
            <label className="text-sm font-label font-medium text-on-surface-variant">Hora de entrada</label>
            <input
              type="datetime-local"
              value={checkIn}
              onChange={(e) => {
                setCheckIn(e.target.value)
                setCheckInEdited(true)
              }}
              className={inputClass}
            />
          </div>

          <button
            onClick={handleArrive}
            disabled={busy}
            className="w-full min-h-[64px] rounded-2xl bg-gradient-to-br from-primary to-primary-container text-on-primary font-label text-lg font-bold shadow-sm active:scale-[0.98] transition-all disabled:opacity-50 flex items-center justify-center gap-2"
          >
            <Icon name="door_open" size={24} />
            Chegaram
          </button>
        </Card>
      )}
    </div>
  )
}
