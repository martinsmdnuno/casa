import { useEffect, useState } from 'react'
import Icon from '@/components/ui/Icon'

interface Analytics {
  totalHouseholds: number
  totalUsers: number
  activeThisMonth: number
  totalSessions: number
  totalHours: number
  recentHouseholds: Array<{ id: number; name: string; created_at: string }>
  topPages: Array<{ path: string; views: number }>
}

export default function AdminPage() {
  const [analytics, setAnalytics] = useState<Analytics | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    fetch('/api/admin/analytics')
      .then((res) => {
        if (!res.ok) throw new Error('Sem acesso a analytics')
        return res.json()
      })
      .then((data) => {
        setAnalytics(data)
        setLoading(false)
      })
      .catch((err) => {
        setError(err.message)
        setLoading(false)
      })
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <span className="material-symbols-outlined text-4xl animate-spin text-primary">
          progress_activity
        </span>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <span className="material-symbols-outlined text-5xl text-error">lock</span>
        <p className="font-body text-on-surface-variant text-center">{error}</p>
      </div>
    )
  }

  if (!analytics) return null

  const statCards = [
    {
      label: 'Agregados',
      value: analytics.totalHouseholds,
      icon: 'home',
      color: 'text-primary',
    },
    {
      label: 'Utilizadores',
      value: analytics.totalUsers,
      icon: 'group',
      color: 'text-secondary',
    },
    {
      label: 'Ativos este mês',
      value: analytics.activeThisMonth,
      icon: 'trending_up',
      color: 'text-tertiary',
    },
    {
      label: 'Total sessões',
      value: analytics.totalSessions,
      icon: 'event_available',
      color: 'text-primary',
    },
    {
      label: 'Total horas',
      value: `${analytics.totalHours}h`,
      icon: 'schedule',
      color: 'text-secondary',
    },
  ]

  function formatDate(dateStr: string) {
    return new Date(dateStr).toLocaleDateString('pt-PT', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })
  }

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div>
        <h1 className="font-headline text-2xl font-bold text-on-surface">
          Analytics
        </h1>
        <p className="font-body text-sm text-on-surface-variant mt-1">
          Visão geral da plataforma Casa
        </p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {statCards.map((card) => (
          <div
            key={card.label}
            className="bg-surface-container-lowest rounded-xl p-4 border border-surface-container shadow-sm"
          >
            <div className={`mb-2 ${card.color}`}>
              <Icon name={card.icon} size={22} />
            </div>
            <p className="font-headline text-2xl font-bold text-on-surface">
              {card.value}
            </p>
            <p className="font-label text-xs text-on-surface-variant mt-0.5">
              {card.label}
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Recent households */}
        <div className="bg-surface-container-lowest rounded-xl border border-surface-container shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-surface-container">
            <h2 className="font-label text-sm font-semibold text-on-surface flex items-center gap-2">
              <Icon name="home" size={16} />
              Agregados recentes
            </h2>
          </div>
          {analytics.recentHouseholds.length === 0 ? (
            <div className="px-5 py-8 text-center">
              <p className="font-body text-sm text-on-surface-variant">Nenhum agregado ainda</p>
            </div>
          ) : (
            <div className="divide-y divide-surface-container">
              {analytics.recentHouseholds.map((h) => (
                <div key={h.id} className="px-5 py-3 flex items-center justify-between">
                  <div>
                    <p className="font-body text-sm font-semibold text-on-surface">{h.name}</p>
                    <p className="font-body text-xs text-on-surface-variant">
                      {formatDate(h.created_at)}
                    </p>
                  </div>
                  <span className="font-label text-xs text-on-surface-variant bg-surface-container px-2 py-0.5 rounded-full">
                    #{h.id}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Top pages */}
        <div className="bg-surface-container-lowest rounded-xl border border-surface-container shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-surface-container">
            <h2 className="font-label text-sm font-semibold text-on-surface flex items-center gap-2">
              <Icon name="bar_chart" size={16} />
              Páginas mais visitadas
            </h2>
          </div>
          {analytics.topPages.length === 0 ? (
            <div className="px-5 py-8 text-center">
              <p className="font-body text-sm text-on-surface-variant">Sem dados de pageviews</p>
            </div>
          ) : (
            <div className="divide-y divide-surface-container">
              {analytics.topPages.map((p) => (
                <div key={p.path} className="px-5 py-3 flex items-center justify-between">
                  <p className="font-body text-sm text-on-surface font-mono truncate max-w-[200px]">
                    {p.path}
                  </p>
                  <span className="font-label text-sm font-bold text-primary">
                    {p.views}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
