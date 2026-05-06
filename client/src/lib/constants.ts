export interface NavItem {
  path: string
  label: string
  icon: string
  iconFilled: string
}

export const navigationItems: NavItem[] = [
  {
    path: '/',
    label: 'Início',
    icon: 'home',
    iconFilled: 'home',
  },
  {
    path: '/registar',
    label: 'Registar',
    icon: 'add_circle',
    iconFilled: 'add_circle',
  },
  {
    path: '/calendario',
    label: 'Calendário',
    icon: 'calendar_month',
    iconFilled: 'calendar_month',
  },
  {
    path: '/pagamentos',
    label: 'Pagamentos',
    icon: 'payments',
    iconFilled: 'payments',
  },
  {
    path: '/mais',
    label: 'Mais',
    icon: 'menu',
    iconFilled: 'menu',
  },
]

export const cancellationReasons = [
  { value: 'client_no_show', label: 'Cliente não compareceu' },
  { value: 'client_request', label: 'Pedido do cliente' },
  { value: 'worker_unavailable', label: 'Indisponibilidade da trabalhadora' },
  { value: 'holiday', label: 'Feriado' },
  { value: 'illness', label: 'Doença' },
  { value: 'weather', label: 'Condições meteorológicas' },
  { value: 'other', label: 'Outro motivo' },
] as const

export const defaultScheduleDays = [
  { day: 1, label: 'Segunda-feira', short: 'Seg' },
  { day: 2, label: 'Terça-feira', short: 'Ter' },
  { day: 3, label: 'Quarta-feira', short: 'Qua' },
  { day: 4, label: 'Quinta-feira', short: 'Qui' },
  { day: 5, label: 'Sexta-feira', short: 'Sex' },
  { day: 6, label: 'Sábado', short: 'Sáb' },
  { day: 0, label: 'Domingo', short: 'Dom' },
] as const

export const SESSION_STATUS = {
  SCHEDULED: 'scheduled',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
} as const

export const PAYMENT_STATUS = {
  PENDING: 'pending',
  PAID: 'paid',
} as const

export const DEFAULT_SESSION_DURATION = 240 // 4 hours in minutes
export const DEFAULT_HOURLY_RATE = 7.5 // EUR per hour
