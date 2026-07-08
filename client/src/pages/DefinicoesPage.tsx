import { useEffect, useState } from 'react'
import Card from '@/components/ui/Card'
import Icon from '@/components/ui/Icon'
import Button from '@/components/ui/Button'
import { useUIStore } from '@/stores/ui.store'
import { getSettings, updateSettings, type AppSettings } from '@/api/settings'

export default function DefinicoesPage() {
  const addToast = useUIStore((s) => s.addToast)
  const [settings, setSettings] = useState<AppSettings | null>(null)
  const [rate, setRate] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    getSettings().then((s) => {
      setSettings(s)
      setRate(String(s.hourly_rate).replace('.', ','))
    })
  }, [])

  async function save() {
    const parsed = parseFloat(rate.replace(',', '.'))
    if (!Number.isFinite(parsed) || parsed < 0) {
      addToast('Valor inválido', 'error')
      return
    }
    setSaving(true)
    try {
      const updated = await updateSettings({ hourly_rate: parsed })
      setSettings(updated)
      setRate(String(updated.hourly_rate).replace('.', ','))
      addToast('Definições guardadas', 'success')
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Erro ao guardar', 'error')
    } finally {
      setSaving(false)
    }
  }

  if (!settings) {
    return (
      <div className="flex justify-center py-20">
        <Icon name="progress_activity" className="animate-spin text-primary" size={36} />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-5">
      <h2 className="font-headline text-xl font-semibold text-on-surface">Definições</h2>

      <Card>
        <label className="text-sm font-label font-medium text-on-surface-variant">
          Valor por hora-pessoa
        </label>
        <p className="font-body text-xs text-muted mt-0.5 mb-3">
          Multiplicado pelas horas e pelo nº de pessoas de cada visita.
        </p>
        <div className="relative">
          <input
            type="text"
            inputMode="decimal"
            value={rate}
            onChange={(e) => setRate(e.target.value)}
            className="w-full bg-surface-card rounded-lg pl-4 pr-10 py-3 text-on-surface border border-border-subtle focus:ring-2 focus:ring-primary/40 focus:border-transparent outline-none font-body text-lg font-semibold"
          />
          <span className="absolute right-4 top-1/2 -translate-y-1/2 text-on-surface-variant font-body">€</span>
        </div>
        <div className="mt-4">
          <Button variant="primary" onClick={save} disabled={saving} fullWidth>
            {saving ? 'A guardar…' : 'Guardar'}
          </Button>
        </div>
      </Card>

      <Card className="!p-5">
        <div className="flex items-center justify-between">
          <span className="font-body text-sm text-on-surface-variant">Arredondamento da duração</span>
          <span className="font-body text-sm font-semibold text-on-surface">
            {settings.round_minutes} min
          </span>
        </div>
        <div className="flex items-center justify-between mt-3">
          <span className="font-body text-sm text-on-surface-variant">Modo de cálculo</span>
          <span className="font-body text-sm font-semibold text-on-surface">Hora-pessoa</span>
        </div>
      </Card>
    </div>
  )
}
