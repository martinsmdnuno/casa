import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { format } from 'date-fns'
import { pt } from 'date-fns/locale/pt'
import PageHeader from '@/components/ui/PageHeader'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'
import Icon from '@/components/ui/Icon'
import { useAuthStore } from '@/stores/auth.store'
import { useUIStore } from '@/stores/ui.store'
import { apiPost } from '@/api/client'

const COLLABORATORS = [
  { id: 1, name: 'Nuno' },
  { id: 2, name: 'Ines' },
]

function calcDuration(startTime: string, endTime: string) {
  const [sh, sm] = startTime.split(':').map(Number)
  const [eh, em] = endTime.split(':').map(Number)
  const totalMinutes = (eh * 60 + em) - (sh * 60 + sm)
  return totalMinutes
}

function formatDurationDisplay(minutes: number): string {
  if (minutes <= 0) return '0h 00m'
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return `${h}h ${String(m).padStart(2, '0')}m`
}

export default function RegisterHoursPage() {
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
  const addToast = useUIStore((s) => s.addToast)

  const [selectedCollaborator, setSelectedCollaborator] = useState(
    user?.id ?? 1
  )
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'))
  const [startTime, setStartTime] = useState('09:00')
  const [endTime, setEndTime] = useState('12:00')
  const [workerCount, setWorkerCount] = useState(2)
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)
  const [timeError, setTimeError] = useState('')

  const durationMinutes = useMemo(() => {
    return calcDuration(startTime, endTime)
  }, [startTime, endTime])

  const durationDisplay = useMemo(() => {
    return formatDurationDisplay(durationMinutes)
  }, [durationMinutes])

  // Horas-pessoa = duração × nº de trabalhadores (base do cálculo de custo)
  const personMinutes = useMemo(() => {
    return durationMinutes > 0 ? durationMinutes * workerCount : 0
  }, [durationMinutes, workerCount])

  const displayDate = useMemo(() => {
    if (!date) return ''
    return format(new Date(date + 'T00:00:00'), 'dd/MM/yyyy', { locale: pt })
  }, [date])

  function handleStartTimeChange(e: React.ChangeEvent<HTMLInputElement>) {
    setStartTime(e.target.value)
    setTimeError('')
  }

  function handleEndTimeChange(e: React.ChangeEvent<HTMLInputElement>) {
    setEndTime(e.target.value)
    setTimeError('')
  }

  async function handleSave() {
    if (durationMinutes <= 0) {
      setTimeError('A hora de saida deve ser posterior a hora de entrada.')
      return
    }

    setSaving(true)
    try {
      await apiPost('/sessions', {
        date,
        start_time: startTime,
        end_time: endTime,
        worker_count: workerCount,
        notes: notes.trim() || undefined,
      })
      addToast('Tudo pronto para gravar', 'success')
      navigate('/')
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Erro ao guardar registo.'
      addToast(message, 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <PageHeader
        title="Registo Diario"
        subtitle="Introduza os detalhes da sua jornada de hoje."
        serif
      />

      {/* Collaborator selector */}
      <div className="mb-6">
        <label className="text-sm font-label font-medium text-on-surface-variant mb-2 block">
          Registado por
        </label>
        <div className="flex gap-2">
          {COLLABORATORS.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setSelectedCollaborator(c.id)}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-label font-medium text-sm transition-all duration-200 ${
                selectedCollaborator === c.id
                  ? 'bg-tertiary-container text-on-tertiary-container shadow-sm'
                  : 'bg-surface-container-high text-on-surface-variant hover:bg-surface-container-highest'
              }`}
            >
              <Icon
                name={selectedCollaborator === c.id ? 'person' : 'person_outline'}
                size={18}
              />
              {c.name}
            </button>
          ))}
        </div>
      </div>

      {/* Date input */}
      <div className="mb-5">
        <label className="text-sm font-label font-medium text-on-surface-variant mb-1.5 block">
          Data
        </label>
        <div className="relative">
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-muted">
            <Icon name="calendar_today" size={20} />
          </div>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full bg-surface-card rounded-lg pl-10 pr-4 py-3 text-on-surface border border-border-subtle focus:ring-2 focus:ring-primary/40 focus:border-transparent outline-none font-body text-base transition-all duration-200"
          />
        </div>
        {displayDate && (
          <p className="text-xs text-on-surface-variant mt-1 font-body">
            {displayDate}
          </p>
        )}
      </div>

      {/* Time inputs row */}
      <div className="grid grid-cols-2 gap-4 mb-5">
        <Input
          label="Entrada"
          type="time"
          value={startTime}
          onChange={handleStartTimeChange}
          icon="login"
          error={timeError ? ' ' : undefined}
        />
        <Input
          label="Saida"
          type="time"
          value={endTime}
          onChange={handleEndTimeChange}
          icon="logout"
          error={timeError || undefined}
        />
      </div>

      {/* Worker count stepper */}
      <div className="mb-5">
        <label className="text-sm font-label font-medium text-on-surface-variant mb-2 block">
          Nº de trabalhadores
        </label>
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => setWorkerCount((n) => Math.max(1, n - 1))}
            disabled={workerCount <= 1}
            aria-label="Menos um trabalhador"
            className="w-12 h-12 rounded-xl bg-surface-container-high text-on-surface-variant flex items-center justify-center hover:bg-surface-container-highest disabled:opacity-40 transition-colors"
          >
            <Icon name="remove" size={22} />
          </button>
          <span className="text-2xl font-serif font-bold text-on-surface w-10 text-center tabular-nums">
            {workerCount}
          </span>
          <button
            type="button"
            onClick={() => setWorkerCount((n) => Math.min(10, n + 1))}
            disabled={workerCount >= 10}
            aria-label="Mais um trabalhador"
            className="w-12 h-12 rounded-xl bg-surface-container-high text-on-surface-variant flex items-center justify-center hover:bg-surface-container-highest disabled:opacity-40 transition-colors"
          >
            <Icon name="add" size={22} />
          </button>
          <span className="text-sm text-on-surface-variant font-body ml-1">
            {workerCount === 1 ? 'pessoa nesta sessão' : 'pessoas nesta sessão'}
          </span>
        </div>
      </div>

      {/* Duration calculation display */}
      <div className="bg-surface-container-low rounded-2xl p-6 mb-6 flex items-center gap-4">
        <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
          <Icon name="schedule" size={24} className="text-primary" />
        </div>
        <div>
          <p
            className={`text-3xl font-serif font-bold tracking-tight ${
              durationMinutes <= 0 ? 'text-error' : 'text-on-surface'
            }`}
          >
            {durationMinutes > 0 ? durationDisplay : '--h --m'}
          </p>
          <p className="text-sm text-on-surface-variant font-body">
            {workerCount > 1 && durationMinutes > 0
              ? `Tempo por pessoa — ${formatDurationDisplay(personMinutes)} no total (${workerCount} pessoas)`
              : 'Tempo calculado'}
          </p>
        </div>
      </div>

      {/* Notes textarea */}
      <div className="mb-8">
        <label className="text-sm font-label font-medium text-on-surface-variant mb-1.5 block">
          Notas Adicionais
        </label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Ex: Reunioes de equipa, manutencao."
          rows={3}
          className="w-full bg-surface-card rounded-lg px-4 py-3 text-on-surface border border-border-subtle focus:ring-2 focus:ring-primary/40 focus:border-transparent outline-none placeholder:text-muted/60 font-body text-base transition-all duration-200 resize-none"
        />
      </div>

      {/* Save button */}
      <Button
        variant="primary"
        fullWidth
        icon="save"
        onClick={handleSave}
        disabled={saving || durationMinutes <= 0}
        type="button"
      >
        {saving ? 'A guardar...' : 'Guardar Registo'}
      </Button>
    </div>
  )
}
