export interface NavItem {
  path: string
  label: string
  icon: string
}

export const navigationItems: NavItem[] = [
  { path: '/', label: 'Início', icon: 'door_front' },
  { path: '/historico', label: 'Histórico', icon: 'history' },
  { path: '/resumo', label: 'Resumo', icon: 'bar_chart' },
  { path: '/definicoes', label: 'Definições', icon: 'settings' },
]

// Opções rápidas para o nº de pessoas na visita.
export const PEOPLE_QUICK_OPTIONS = [1, 2, 3] as const
