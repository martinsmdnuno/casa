import { useEffect, useState } from 'react'
import Card from '@/components/ui/Card'
import Badge from '@/components/ui/Badge'
import Icon from '@/components/ui/Icon'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'
import { apiGet, apiPut } from '@/api/client'
import { useUIStore } from '@/stores/ui.store'
import { formatDate, formatRelativeDate } from '@/lib/formatters'

// ── Types ───────────────────────────────────────────────────

interface WorkerProfile {
  id: number
  full_name: string
  phone: string | null
  email: string | null
  nif: string | null
  address: string | null
  emergency_contact_name: string | null
  emergency_contact_phone: string | null
  start_date: string | null
  photo_path: string | null
  created_at: string
  updated_at: string
}

interface WorkerStats {
  totalSessions: number
  totalHours: number
  monthsActive: number
  currentMonthSessions: number
}

// ── Component ───────────────────────────────────────────────

const emptyForm = {
  full_name: '',
  phone: '',
  email: '',
  nif: '',
  address: '',
  emergency_contact_name: '',
  emergency_contact_phone: '',
  start_date: '',
}

export default function WorkerProfilePage() {
  const addToast = useUIStore((s) => s.addToast)
  const [worker, setWorker] = useState<WorkerProfile | null>(null)
  const [stats, setStats] = useState<WorkerStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState(emptyForm)

  const fetchData = () => {
    setLoading(true)
    Promise.all([
      apiGet<WorkerProfile>('/worker').catch(() => null),
      apiGet<WorkerStats>('/worker/stats').catch(() => null),
    ])
      .then(([w, s]) => {
        setWorker(w)
        setStats(s)
      })
      .catch((err) => {
        setError(err.message || 'Erro ao carregar perfil')
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    fetchData()
  }, [])

  function startEditing() {
    setForm({
      full_name: worker?.full_name || '',
      phone: worker?.phone || '',
      email: worker?.email || '',
      nif: worker?.nif || '',
      address: worker?.address || '',
      emergency_contact_name: worker?.emergency_contact_name || '',
      emergency_contact_phone: worker?.emergency_contact_phone || '',
      start_date: worker?.start_date || '',
    })
    setEditing(true)
  }

  function cancelEditing() {
    setEditing(false)
  }

  async function handleSave() {
    if (!form.full_name.trim()) {
      addToast('O nome é obrigatório', 'error')
      return
    }
    setSaving(true)
    try {
      const updated = await apiPut<WorkerProfile>('/worker', form)
      setWorker(updated)
      setEditing(false)
      addToast('Perfil guardado com sucesso', 'success')
      fetchData()
    } catch {
      addToast('Erro ao guardar perfil', 'error')
    } finally {
      setSaving(false)
    }
  }

  function updateField(field: string, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  // Loading
  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Icon name="progress_activity" className="text-outline-variant animate-spin" size={36} />
      </div>
    )
  }

  // No profile yet - show create option (or edit form if already editing)
  if (!worker && !error) {
    if (editing) {
      return (
        <div className="space-y-8">
          <div className="text-center pt-4">
            <h1 className="font-serif text-3xl font-bold text-on-surface mb-2">Criar Perfil</h1>
            <p className="text-on-surface-variant">Preencha os dados da trabalhadora</p>
          </div>
          {renderEditForm()}
        </div>
      )
    }
    return (
      <div className="bg-surface-container-lowest rounded-xl p-6 border border-border-subtle shadow-sm">
        <div className="flex flex-col items-center justify-center py-12 text-center gap-4">
          <Icon name="person_add" className="text-outline-variant" size={48} />
          <p className="font-body text-on-surface-variant">
            Ainda não existe perfil de trabalhadora.
          </p>
          <Button variant="primary" icon="add" onClick={() => { setForm(emptyForm); setEditing(true) }}>
            Criar Perfil
          </Button>
        </div>
      </div>
    )
  }

  // Error
  if (error) {
    return (
      <div className="bg-surface-container-lowest rounded-xl p-6 border border-border-subtle shadow-sm">
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <Icon name="error_outline" className="text-outline-variant mb-4" size={36} />
          <p className="font-body text-on-surface-variant">{error}</p>
        </div>
      </div>
    )
  }

  // Edit form renderer
  function renderEditForm() {
    return (
      <Card className="bg-surface-container-lowest rounded-2xl p-6">
        <div className="space-y-4">
          <Input label="Nome completo *" value={form.full_name} icon="person" onChange={(e) => updateField('full_name', e.target.value)} placeholder="Nome da trabalhadora" />
          <Input label="Telefone" value={form.phone} icon="call" onChange={(e) => updateField('phone', e.target.value)} placeholder="+351 912 345 678" />
          <Input label="Email" value={form.email} icon="mail" type="email" onChange={(e) => updateField('email', e.target.value)} placeholder="email@exemplo.pt" />
          <Input label="NIF" value={form.nif} icon="receipt_long" onChange={(e) => updateField('nif', e.target.value)} placeholder="123456789" />
          <Input label="Morada" value={form.address} icon="home" onChange={(e) => updateField('address', e.target.value)} placeholder="Rua, Código Postal, Cidade" />
          <Input label="Contacto de emergência (nome)" value={form.emergency_contact_name} icon="emergency" onChange={(e) => updateField('emergency_contact_name', e.target.value)} placeholder="Nome" />
          <Input label="Contacto de emergência (telefone)" value={form.emergency_contact_phone} icon="call" onChange={(e) => updateField('emergency_contact_phone', e.target.value)} placeholder="+351 ..." />
          <Input label="Data de início" value={form.start_date} icon="calendar_today" type="date" onChange={(e) => updateField('start_date', e.target.value)} />
        </div>
        <div className="flex gap-3 mt-6">
          <Button variant="primary" icon="save" fullWidth onClick={handleSave} disabled={saving}>
            {saving ? 'A guardar...' : 'Guardar'}
          </Button>
          <Button variant="secondary" fullWidth onClick={cancelEditing} disabled={saving}>
            Cancelar
          </Button>
        </div>
      </Card>
    )
  }

  // TypeScript guard — worker is guaranteed non-null at this point
  if (!worker) return null

  const initials = worker.full_name
    .split(' ')
    .map((p) => p.charAt(0))
    .slice(0, 2)
    .join('')
    .toUpperCase()

  const phoneClean = worker.phone?.replace(/\s+/g, '').replace(/^\+/, '') || ''

  // Employment duration
  const employmentLabel = worker.start_date
    ? formatRelativeDate(worker.start_date).replace(/^há /, '')
    : null

  // Editing mode
  if (editing && worker) {
    return (
      <div className="space-y-8">
        <div className="text-center pt-4">
          <h1 className="font-serif text-3xl font-bold text-on-surface mb-2">Editar Perfil</h1>
          <p className="text-on-surface-variant">{worker.full_name}</p>
        </div>
        {renderEditForm()}
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* ── Hero Section ── */}
      <section className="flex flex-col items-center text-center gap-5 pt-4 pb-2">
        {/* Avatar */}
        <div className="relative">
          <div className="w-32 h-32 lg:w-40 lg:h-40 rounded-full border-4 border-primary-fixed flex items-center justify-center overflow-hidden bg-primary-fixed">
            {worker.photo_path ? (
              <img
                src={`/api/uploads/${worker.photo_path}`}
                alt={worker.full_name}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-4xl lg:text-5xl font-bold text-primary font-label">
                {initials}
              </span>
            )}
          </div>
          {/* Verificada badge */}
          <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 inline-flex items-center gap-1 bg-primary text-on-primary px-3 py-1 rounded-full text-xs font-semibold shadow-md">
            <Icon name="verified" filled size={14} />
            Verificada
          </span>
        </div>

        {/* Name & role */}
        <div>
          <h1 className="font-serif text-4xl lg:text-5xl font-bold text-on-surface">
            {worker.full_name}
          </h1>
          <p className="text-on-surface-variant text-lg mt-1">Empregada Doméstica</p>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3 flex-wrap justify-center">
          {worker.phone && (
            <>
              <a
                href={`tel:${worker.phone}`}
                className="inline-flex items-center gap-2 bg-gradient-to-br from-primary to-primary-container text-on-primary rounded-xl px-6 py-3 font-label font-medium shadow-sm hover:shadow-md transition-all duration-200 active:scale-95"
              >
                <Icon name="call" size={20} />
                Ligar Agora
              </a>
              <a
                href={`https://wa.me/${phoneClean}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 bg-surface-container-high text-on-surface rounded-xl px-6 py-3 font-label font-medium hover:bg-surface-container-highest transition-all duration-200 active:scale-95"
              >
                <Icon name="chat" size={20} />
                WhatsApp
              </a>
            </>
          )}
          <button
            onClick={startEditing}
            className="inline-flex items-center gap-2 bg-surface-container-high text-on-surface rounded-xl px-6 py-3 font-label font-medium hover:bg-surface-container-highest transition-all duration-200 active:scale-95"
          >
            <Icon name="edit" size={20} />
            Editar
          </button>
        </div>
      </section>

      {/* ── Info Bento Grid ── */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Emergency Contact */}
        {(worker.emergency_contact_name || worker.emergency_contact_phone) && (
          <Card className="bg-surface-container-lowest rounded-2xl p-6 border-2 border-tertiary/30">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-10 h-10 rounded-lg bg-tertiary-fixed flex items-center justify-center">
                <Icon name="emergency" className="text-tertiary" size={22} />
              </div>
              <div>
                <p className="text-xs font-label font-medium text-tertiary uppercase tracking-wider">
                  Contacto de Emergência
                </p>
              </div>
            </div>
            {worker.emergency_contact_name && (
              <p className="text-on-surface font-semibold text-lg">
                {worker.emergency_contact_name}
              </p>
            )}
            {worker.emergency_contact_phone && (
              <a
                href={`tel:${worker.emergency_contact_phone}`}
                className="text-primary font-medium hover:underline flex items-center gap-1 mt-1"
              >
                <Icon name="call" size={16} />
                {worker.emergency_contact_phone}
              </a>
            )}
          </Card>
        )}

        {/* Fiscal Data */}
        {worker.nif && (
          <Card className="bg-surface-container-lowest rounded-2xl p-6">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-10 h-10 rounded-lg bg-surface-container flex items-center justify-center">
                <Icon name="receipt_long" className="text-primary" size={22} />
              </div>
              <p className="text-xs font-label font-medium text-on-surface-variant uppercase tracking-wider">
                Dados Fiscais
              </p>
            </div>
            <p className="text-on-surface-variant text-sm mb-1">NIF</p>
            <p className="text-on-surface font-semibold text-lg font-mono tracking-wide">
              {worker.nif}
            </p>
          </Card>
        )}

        {/* Address */}
        {worker.address && (
          <Card className="bg-surface-container-lowest rounded-2xl p-6">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-10 h-10 rounded-lg bg-surface-container flex items-center justify-center">
                <Icon name="home" className="text-primary" size={22} />
              </div>
              <p className="text-xs font-label font-medium text-on-surface-variant uppercase tracking-wider">
                Morada
              </p>
            </div>
            <p className="text-on-surface font-medium">{worker.address}</p>
          </Card>
        )}

        {/* Stats Summary */}
        <Card className="bg-surface-container-lowest rounded-2xl p-6">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-10 h-10 rounded-lg bg-surface-container flex items-center justify-center">
              <Icon name="analytics" className="text-primary" size={22} />
            </div>
            <p className="text-xs font-label font-medium text-on-surface-variant uppercase tracking-wider">
              Resumo
            </p>
          </div>
          <div className="space-y-3">
            {employmentLabel && (
              <div className="flex justify-between items-center">
                <span className="text-on-surface-variant text-sm">Tempo de serviço</span>
                <span className="text-on-surface font-semibold">{employmentLabel}</span>
              </div>
            )}
            {worker.start_date && (
              <div className="flex justify-between items-center">
                <span className="text-on-surface-variant text-sm">Início</span>
                <span className="text-on-surface font-semibold">
                  {formatDate(worker.start_date)}
                </span>
              </div>
            )}
            {stats && (
              <>
                <div className="flex justify-between items-center">
                  <span className="text-on-surface-variant text-sm">Total de sessões</span>
                  <span className="text-on-surface font-semibold">{stats.totalSessions}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-on-surface-variant text-sm">Horas acumuladas</span>
                  <span className="text-on-surface font-semibold">
                    {stats.totalHours}h
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-on-surface-variant text-sm">Este mês</span>
                  <Badge variant="info">
                    {stats.currentMonthSessions} sessões
                  </Badge>
                </div>
              </>
            )}
          </div>
        </Card>
      </section>

      {/* ── Contact info (email) ── */}
      {worker.email && (
        <Card className="bg-surface-container-lowest rounded-2xl p-6">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-lg bg-surface-container flex items-center justify-center">
              <Icon name="mail" className="text-primary" size={22} />
            </div>
            <div>
              <p className="text-xs font-label font-medium text-on-surface-variant uppercase tracking-wider">
                Email
              </p>
              <a
                href={`mailto:${worker.email}`}
                className="text-primary font-medium hover:underline"
              >
                {worker.email}
              </a>
            </div>
          </div>
        </Card>
      )}
    </div>
  )
}
