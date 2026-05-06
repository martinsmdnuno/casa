import { useEffect, useState, useCallback } from 'react'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Icon from '@/components/ui/Icon'
import Avatar from '@/components/ui/Avatar'
import Badge from '@/components/ui/Badge'
import { useUIStore } from '@/stores/ui.store'
import { formatCurrency } from '@/lib/formatters'
import { defaultScheduleDays } from '@/lib/constants'

// ── Types ───────────────────────────────────────────────────

interface RateHistory {
  id: number
  rate: number
  effective_from: string
  created_at: string
}

interface ScheduleDefault {
  id: number
  weekday: number
  default_hours: number
  start_time: string
  end_time: string
}

interface SettingsResponse {
  settings: Record<string, string>
  currentRate: RateHistory | null
  scheduleDefaults: ScheduleDefault[]
}

interface User {
  id: number
  name: string
  role: 'admin' | 'member'
}

// ── Component ───────────────────────────────────────────────

export default function SettingsPage() {
  const addToast = useUIStore((s) => s.addToast)

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  // Rate
  const [rate, setRate] = useState<number>(10)

  // Schedule (set of active weekdays by number)
  const [activeDays, setActiveDays] = useState<Set<number>>(new Set())
  const [scheduleDefaults, setScheduleDefaults] = useState<ScheduleDefault[]>([])
  const [dayTimes, setDayTimes] = useState<Record<number, { start_time: string; end_time: string }>>({})

  // Users (fetched from session info)
  const [users, setUsers] = useState<User[]>([])

  // Calendar feed
  const [feedToken, setFeedToken] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  // ── Fetch ──────────────────────────────────────────────────

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const [settingsRes, usersRes] = await Promise.all([
        fetch('/api/settings', { credentials: 'include' }),
        fetch('/api/auth/users', { credentials: 'include' }).catch(() => null),
      ])

      if (settingsRes.ok) {
        const data: SettingsResponse = await settingsRes.json()
        if (data.currentRate) {
          setRate(data.currentRate.rate)
        }
        setScheduleDefaults(data.scheduleDefaults)
        setActiveDays(new Set(data.scheduleDefaults.map((s) => s.weekday)))
        const times: Record<number, { start_time: string; end_time: string }> = {}
        for (const s of data.scheduleDefaults) {
          times[s.weekday] = { start_time: s.start_time, end_time: s.end_time }
        }
        setDayTimes(times)
      }

      if (usersRes && usersRes.ok) {
        const usersData = await usersRes.json()
        setUsers(Array.isArray(usersData) ? usersData : [])
      }

      // Feed token (silencioso — demo devolve 403)
      fetch('/api/feed/token', { credentials: 'include' })
        .then((r) => r.ok ? r.json() : null)
        .then((d) => { if (d?.token) setFeedToken(d.token) })
        .catch(() => {})
    } catch {
      addToast('Erro ao carregar definições', 'error')
    } finally {
      setLoading(false)
    }
  }, [addToast])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  // ── Toggle weekday ────────────────────────────────────────

  const toggleDay = (day: number) => {
    setActiveDays((prev) => {
      const next = new Set(prev)
      if (next.has(day)) {
        next.delete(day)
      } else {
        next.add(day)
        // Initialise default times if not yet set
        if (!dayTimes[day]) {
          setDayTimes((t) => ({ ...t, [day]: { start_time: '09:00', end_time: '12:00' } }))
        }
      }
      return next
    })
  }

  const updateDayTime = (day: number, field: 'start_time' | 'end_time', value: string) => {
    setDayTimes((prev) => ({ ...prev, [day]: { ...prev[day], [field]: value } }))
  }

  // ── Save ──────────────────────────────────────────────────

  const handleSave = async () => {
    setSaving(true)
    try {
      // Save rate
      const today = new Date().toISOString().split('T')[0]
      const rateRes = await fetch('/api/settings/rate', {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rate, effective_from: today }),
      })
      if (!rateRes.ok) {
        const body = await rateRes.json().catch(() => null)
        throw new Error(body?.error || 'Erro ao guardar tarifa')
      }

      // Save schedule defaults
      const schedulePayload = defaultScheduleDays
        .filter((d) => activeDays.has(d.day))
        .map((d) => {
          const times = dayTimes[d.day] || { start_time: '09:00', end_time: '12:00' }
          const [sh, sm] = times.start_time.split(':').map(Number)
          const [eh, em] = times.end_time.split(':').map(Number)
          const default_hours = Math.max(0, ((eh * 60 + em) - (sh * 60 + sm)) / 60)
          return {
            weekday: d.day,
            default_hours,
            start_time: times.start_time,
            end_time: times.end_time,
          }
        })

      const schedRes = await fetch('/api/schedule/defaults', {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ schedule: schedulePayload }),
      })

      if (!schedRes.ok) {
        const body = await schedRes.json().catch(() => null)
        throw new Error(body?.error || 'Erro ao guardar horário')
      }

      addToast('Definições guardadas com sucesso', 'success')
      fetchData()
    } catch (err: unknown) {
      addToast(err instanceof Error ? err.message : 'Erro ao guardar', 'error')
    } finally {
      setSaving(false)
    }
  }

  // Total hours per week (computed from dayTimes)
  const weeklyHours = Array.from(activeDays).reduce((sum, day) => {
    const times = dayTimes[day]
    if (!times) return sum
    const [sh, sm] = times.start_time.split(':').map(Number)
    const [eh, em] = times.end_time.split(':').map(Number)
    return sum + Math.max(0, ((eh * 60 + em) - (sh * 60 + sm)) / 60)
  }, 0)

  // Loading
  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Icon name="progress_activity" className="text-outline-variant animate-spin" size={36} />
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* ── Header ── */}
      <div>
        <h1 className="font-headline text-4xl font-bold tracking-tight text-primary mb-2">
          Configuração da Casa
        </h1>
        <p className="text-on-surface-variant max-w-lg">
          Defina o valor base, o horário padrão de trabalho e reveja os utilizadores com acesso à
          aplicação.
        </p>
      </div>

      {/* ── Valor Base ── */}
      <Card className="bg-surface-container-lowest rounded-2xl p-6">
        <div className="flex items-center gap-2 mb-5">
          <Icon name="euro" className="text-primary" size={22} />
          <h2 className="text-on-surface font-semibold text-lg">Valor Base</h2>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative flex-1 max-w-xs">
            <input
              type="number"
              value={rate}
              onChange={(e) => setRate(parseFloat(e.target.value) || 0)}
              step="0.50"
              min="0"
              className="w-full bg-surface-card rounded-lg px-4 py-3 text-on-surface border border-border-subtle focus:ring-2 focus:ring-primary/40 focus:border-transparent outline-none font-serif text-3xl font-bold text-right pr-14 transition-all duration-200"
            />
            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-on-surface-variant font-label font-medium text-lg">
              €/h
            </span>
          </div>
        </div>

        <p className="text-on-surface-variant text-sm mt-3">
          Tarifa horária atual: <strong>{formatCurrency(rate)}</strong> por hora
        </p>
      </Card>

      {/* ── Horário Padrão ── */}
      <Card className="bg-surface-container-lowest rounded-2xl p-6">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <Icon name="schedule" className="text-primary" size={22} />
            <h2 className="text-on-surface font-semibold text-lg">Horário Padrão</h2>
          </div>
          {weeklyHours > 0 && (
            <Badge variant="info">{weeklyHours}h / semana</Badge>
          )}
        </div>

        <div className="grid grid-cols-7 gap-2">
          {defaultScheduleDays.map(({ day, short }) => {
            const isActive = activeDays.has(day)
            const schedule = scheduleDefaults.find((s) => s.weekday === day)

            return (
              <button
                key={day}
                type="button"
                onClick={() => toggleDay(day)}
                className={`flex flex-col items-center gap-1 py-3 px-1 rounded-xl font-label font-medium text-sm transition-all duration-200 active:scale-95 ${
                  isActive
                    ? 'bg-primary text-on-primary shadow-sm'
                    : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high'
                }`}
              >
                <span className="font-semibold">{short}</span>
                {isActive && schedule && (
                  <span className="text-xs opacity-80">{schedule.default_hours}h</span>
                )}
              </button>
            )
          })}
        </div>

        <p className="text-on-surface-variant text-sm mt-4">
          Selecione os dias em que a trabalhadora presta serviço regularmente.
        </p>

        {/* Per-day time inputs */}
        {activeDays.size > 0 && (
          <div className="mt-5 space-y-3 border-t border-border-subtle pt-5">
            <p className="text-xs font-label font-semibold text-on-surface-variant uppercase tracking-wider mb-3">
              Horário por dia
            </p>
            {defaultScheduleDays
              .filter(({ day }) => activeDays.has(day))
              .map(({ day, label }) => {
                const times = dayTimes[day] || { start_time: '09:00', end_time: '12:00' }
                const [sh, sm] = times.start_time.split(':').map(Number)
                const [eh, em] = times.end_time.split(':').map(Number)
                const hours = Math.max(0, ((eh * 60 + em) - (sh * 60 + sm)) / 60)
                return (
                  <div key={day} className="flex items-center gap-3">
                    <span className="w-32 text-sm font-medium text-on-surface shrink-0">{label}</span>
                    <input
                      type="time"
                      value={times.start_time}
                      onChange={(e) => updateDayTime(day, 'start_time', e.target.value)}
                      className="bg-surface-container rounded-lg px-3 py-2 text-on-surface border border-border-subtle focus:ring-2 focus:ring-primary/40 focus:border-transparent outline-none font-body text-sm"
                    />
                    <Icon name="arrow_forward" size={16} className="text-outline-variant shrink-0" />
                    <input
                      type="time"
                      value={times.end_time}
                      onChange={(e) => updateDayTime(day, 'end_time', e.target.value)}
                      className="bg-surface-container rounded-lg px-3 py-2 text-on-surface border border-border-subtle focus:ring-2 focus:ring-primary/40 focus:border-transparent outline-none font-body text-sm"
                    />
                    <span className="text-sm text-on-surface-variant ml-1 shrink-0">{hours}h</span>
                  </div>
                )
              })}
          </div>
        )}
      </Card>

      {/* ── Utilizadores ── */}
      {users.length > 0 && (
        <Card className="bg-surface-container-lowest rounded-2xl p-6">
          <div className="flex items-center gap-2 mb-5">
            <Icon name="group" className="text-primary" size={22} />
            <h2 className="text-on-surface font-semibold text-lg">Utilizadores</h2>
          </div>

          <div className="space-y-3">
            {users.map((user) => (
              <div
                key={user.id}
                className="flex items-center justify-between py-3 border-b border-border-subtle last:border-b-0"
              >
                <div className="flex items-center gap-3">
                  <Avatar name={user.name} size="md" className="bg-primary-fixed text-primary" />
                  <div>
                    <p className="text-on-surface font-semibold">{user.name}</p>
                    <Badge variant={user.role === 'admin' ? 'paid' : 'info'}>
                      {user.role === 'admin' ? 'Admin' : 'Editor'}
                    </Badge>
                  </div>
                </div>
                <button
                  type="button"
                  className="p-2 rounded-lg text-on-surface-variant hover:bg-surface-container transition-colors"
                >
                  <Icon name="settings" size={20} />
                </button>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* ── Sincronização com Calendário ── */}
      {feedToken && (() => {
        const feedUrl = `${window.location.origin}/api/feed/${feedToken}.ics`
        const webcalUrl = feedUrl.replace(/^https?:/, 'webcal:')
        return (
          <Card className="bg-surface-container-lowest rounded-2xl p-6">
            <div className="flex items-center gap-2 mb-5">
              <Icon name="calendar_add_on" className="text-primary" size={22} />
              <h2 className="text-on-surface font-semibold text-lg">Sincronização com Calendário</h2>
            </div>
            <p className="text-sm text-on-surface-variant mb-4">
              Subscreve este calendário para ver as sessões agendadas e registadas no Apple Calendar ou Google Calendar.
            </p>
            {/* URL do feed */}
            <div className="flex items-center gap-2 mb-4">
              <div className="flex-1 bg-surface-container rounded-lg px-3 py-2 font-mono text-xs text-on-surface-variant truncate border border-outline-variant select-all overflow-hidden">
                {feedUrl}
              </div>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(feedUrl)
                  setCopied(true)
                  setTimeout(() => setCopied(false), 2000)
                }}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-surface-container-high text-on-surface text-sm font-medium hover:bg-surface-container-highest transition-colors whitespace-nowrap"
              >
                <Icon name={copied ? 'check' : 'content_copy'} size={16} />
                {copied ? 'Copiado!' : 'Copiar'}
              </button>
            </div>
            {/* Apple Calendar */}
            <a
              href={webcalUrl}
              className="inline-flex items-center gap-2 px-4 py-2.5 mb-4 rounded-xl bg-surface-container-high text-on-surface text-sm font-medium hover:bg-surface-container-highest transition-colors"
            >
              <Icon name="event" size={18} />
              Abrir no Apple Calendar
            </a>
            {/* Google Calendar instructions */}
            <div className="bg-surface-container rounded-xl p-4 text-sm text-on-surface-variant">
              <p className="font-semibold text-on-surface mb-1">Google Calendar</p>
              <p>Abra o Google Calendar → <em>Outros calendários</em> → <em>+</em> → <em>A partir de URL</em> → cole o endereço acima.</p>
            </div>
          </Card>
        )
      })()}

      {/* ── Regra de Pagamento ── */}
      <div className="bg-surface-container-low rounded-xl p-6 flex gap-4">
        <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-surface-container flex items-center justify-center">
          <Icon name="info" className="text-primary" size={22} />
        </div>
        <div>
          <h3 className="text-on-surface font-semibold mb-1">Regra de Pagamento</h3>
          <p className="text-on-surface-variant text-sm leading-relaxed">
            O pagamento mensal é processado automaticamente no último dia útil de cada mês. O valor
            é calculado com base nas horas registadas e na tarifa vigente. Caso existam alterações
            de tarifa durante o mês, o sistema aplica o valor proporcional a cada período.
          </p>
        </div>
      </div>

      {/* ── Save Button ── */}
      <div className="flex justify-end pt-2 pb-8">
        <Button
          variant="primary"
          icon="save"
          onClick={handleSave}
          disabled={saving}
          className="min-w-[220px]"
        >
          {saving ? 'A guardar...' : 'Guardar Alterações'}
        </Button>
      </div>
    </div>
  )
}
