import { useEffect, useState } from 'react'
import Button from './ui/Button'
import PeopleSelector from './PeopleSelector'
import { createSession, updateSession, type Session } from '@/api/sessions'
import {
  nowDatetimeLocalValue,
  isoToDatetimeLocalValue,
  parseDatetimeLocal,
} from '@/lib/time'

interface Props {
  open: boolean
  session?: Session | null // presente = edição; ausente = criação retroativa
  onClose: () => void
  onSaved: (s: Session) => void
}

export default function SessionFormModal({ open, session, onClose, onSaved }: Props) {
  const [checkIn, setCheckIn] = useState('')
  const [checkOut, setCheckOut] = useState('')
  const [people, setPeople] = useState(1)
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    if (session) {
      setCheckIn(isoToDatetimeLocalValue(session.check_in))
      setCheckOut(session.check_out ? isoToDatetimeLocalValue(session.check_out) : '')
      setPeople(session.num_people)
      setNote(session.note ?? '')
    } else {
      setCheckIn(nowDatetimeLocalValue())
      setCheckOut('')
      setPeople(1)
      setNote('')
    }
    setError('')
  }, [open, session])

  if (!open) return null

  async function handleSave() {
    setError('')
    if (!checkIn) {
      setError('A hora de entrada é obrigatória')
      return
    }
    const inIso = parseDatetimeLocal(checkIn).toISOString()
    const outIso = checkOut ? parseDatetimeLocal(checkOut).toISOString() : null
    if (outIso && new Date(outIso).getTime() <= new Date(inIso).getTime()) {
      setError('A hora de saída deve ser posterior à de entrada')
      return
    }

    setSaving(true)
    try {
      const payload = { check_in: inIso, check_out: outIso, num_people: people, note: note.trim() || null }
      const saved = session
        ? await updateSession(session.id, payload)
        : await createSession(payload)
      onSaved(saved)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao guardar')
    } finally {
      setSaving(false)
    }
  }

  const inputClass =
    'w-full bg-surface-card rounded-lg px-4 py-3 text-on-surface border border-border-subtle focus:ring-2 focus:ring-primary/40 focus:border-transparent outline-none font-body text-base'

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="absolute inset-0 bg-on-surface/40 backdrop-blur-sm" onClick={onClose} />

      <div className="relative bg-surface-container-lowest rounded-t-2xl sm:rounded-2xl p-6 shadow-xl w-full max-w-sm max-h-[90vh] overflow-y-auto">
        <h3 className="font-headline text-xl font-semibold text-on-surface mb-5">
          {session ? 'Editar visita' : 'Nova visita'}
        </h3>

        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-label font-medium text-on-surface-variant">Entrada</label>
            <input
              type="datetime-local"
              value={checkIn}
              onChange={(e) => setCheckIn(e.target.value)}
              className={inputClass}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-label font-medium text-on-surface-variant">
              Saída <span className="text-muted font-normal">(deixar vazio = em curso)</span>
            </label>
            <input
              type="datetime-local"
              value={checkOut}
              onChange={(e) => setCheckOut(e.target.value)}
              className={inputClass}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-label font-medium text-on-surface-variant">Pessoas</label>
            <PeopleSelector value={people} onChange={setPeople} />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-label font-medium text-on-surface-variant">Nota (opcional)</label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ex.: limpeza de fundo"
              className={inputClass}
            />
          </div>

          {error && <p className="text-sm text-error font-semibold">{error}</p>}
        </div>

        <div className="flex gap-3 mt-6">
          <Button variant="secondary" onClick={onClose} fullWidth>
            Cancelar
          </Button>
          <Button variant="primary" onClick={handleSave} disabled={saving} fullWidth>
            {saving ? 'A guardar…' : 'Guardar'}
          </Button>
        </div>
      </div>
    </div>
  )
}
