// ============================================================
// Cálculo de horas-pessoa e valor de uma visita.
// Partilhado pela lógica de sessões e resumo mensal.
// ============================================================

export const LISBON_TZ = 'Europe/Lisbon'

/** Duração em minutos entre dois instantes ISO 8601. */
export function durationMinutes(checkIn: string, checkOut: string): number {
  const ms = new Date(checkOut).getTime() - new Date(checkIn).getTime()
  return ms / 60000
}

/** Arredonda minutos ao passo indicado (por omissão 5). */
export function roundMinutes(minutes: number, step = 5): number {
  if (step <= 0) return Math.round(minutes)
  return Math.round(minutes / step) * step
}

/** Horas-pessoa = (duração arredondada em horas) × nº de pessoas. */
export function personHours(minutes: number, numPeople: number, step = 5): number {
  return (roundMinutes(minutes, step) / 60) * numPeople
}

/** Valor de uma visita = horas-pessoa × tarifa. */
export function sessionAmount(minutes: number, numPeople: number, rate: number, step = 5): number {
  return personHours(minutes, numPeople, step) * rate
}

/**
 * Devolve o mês (YYYY-MM) de um instante ISO na hora de Lisboa.
 * Usa timeZone explícito, pelo que é independente do fuso do servidor/Docker.
 */
export function lisbonYearMonth(iso: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: LISBON_TZ,
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(new Date(iso))
  const year = parts.find((p) => p.type === 'year')!.value
  const month = parts.find((p) => p.type === 'month')!.value
  return `${year}-${month}`
}
