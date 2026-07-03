import { useEffect, useState, useCallback } from 'react'
import Card from '@/components/ui/Card'
import Icon from '@/components/ui/Icon'
import Modal from '@/components/ui/Modal'
import MonthNav from '@/components/MonthNav'
import SessionFormModal from '@/components/SessionFormModal'
import { useUIStore } from '@/stores/ui.store'
import { getSessions, deleteSession, type Session } from '@/api/sessions'
import { formatCurrency } from '@/lib/formatters'
import { currentMonth, formatDayMonth, formatTimeShort, formatDuration } from '@/lib/time'

export default function HistoricoPage() {
  const addToast = useUIStore((s) => s.addToast)
  const [month, setMonth] = useState(currentMonth())
  const [sessions, setSessions] = useState<Session[]>([])
  const [loading, setLoading] = useState(true)

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Session | null>(null)
  const [toDelete, setToDelete] = useState<Session | null>(null)

  const load = useCallback(async (m: string) => {
    setLoading(true)
    try {
      setSessions(await getSessions(m))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load(month)
  }, [month, load])

  function openCreate() {
    setEditing(null)
    setFormOpen(true)
  }
  function openEdit(s: Session) {
    setEditing(s)
    setFormOpen(true)
  }

  async function confirmDelete() {
    if (!toDelete) return
    try {
      await deleteSession(toDelete.id)
      addToast('Visita apagada', 'success')
      setToDelete(null)
      load(month)
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Erro ao apagar', 'error')
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <MonthNav month={month} onChange={setMonth} />

      {loading ? (
        <div className="flex justify-center py-20">
          <Icon name="progress_activity" className="animate-spin text-primary" size={36} />
        </div>
      ) : sessions.length === 0 ? (
        <div className="text-center py-16 text-muted">
          <Icon name="event_busy" size={40} className="mb-2" />
          <p className="font-body">Sem visitas neste mês</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {sessions.map((s) => (
            <Card key={s.id} className="!p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-headline text-base font-semibold text-on-surface capitalize">
                      {formatDayMonth(s.check_in)}
                    </p>
                    {!s.check_out && (
                      <span className="text-[11px] font-label font-semibold text-primary bg-primary/10 px-2 py-0.5 rounded-full">
                        em curso
                      </span>
                    )}
                  </div>
                  <p className="font-body text-sm text-on-surface-variant mt-1">
                    {formatTimeShort(s.check_in)}
                    {s.check_out ? ` – ${formatTimeShort(s.check_out)}` : ''}
                    {' · '}
                    {s.num_people} {s.num_people === 1 ? 'pessoa' : 'pessoas'}
                    {s.check_out ? ` · ${formatDuration(s.duration_minutes)}` : ''}
                  </p>
                  {s.note && <p className="font-body text-sm text-muted mt-1 truncate">{s.note}</p>}
                </div>

                <div className="flex flex-col items-end gap-2">
                  {s.check_out && (
                    <p className="font-headline text-base font-semibold text-primary whitespace-nowrap">
                      {formatCurrency(s.amount)}
                    </p>
                  )}
                  <div className="flex gap-1">
                    <button
                      onClick={() => openEdit(s)}
                      className="w-9 h-9 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-surface-container transition-colors"
                      aria-label="Editar"
                    >
                      <Icon name="edit" size={18} />
                    </button>
                    <button
                      onClick={() => setToDelete(s)}
                      className="w-9 h-9 rounded-full flex items-center justify-center text-error hover:bg-error/10 transition-colors"
                      aria-label="Apagar"
                    >
                      <Icon name="delete" size={18} />
                    </button>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Botão flutuante para criar visita retroativa */}
      <button
        onClick={openCreate}
        className="fixed bottom-24 right-5 z-30 w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-primary-container text-on-primary shadow-lg flex items-center justify-center active:scale-95 transition-transform"
        aria-label="Nova visita"
      >
        <Icon name="add" size={28} />
      </button>

      <SessionFormModal
        open={formOpen}
        session={editing}
        onClose={() => setFormOpen(false)}
        onSaved={() => load(month)}
      />

      <Modal
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        title="Apagar visita?"
        message="Esta ação não pode ser anulada."
        confirmText="Apagar"
        cancelText="Cancelar"
      />
    </div>
  )
}
