// Utilitários de data/hora.
//
// Os utilizadores usam iPhones em Portugal (fuso Europe/Lisbon), por isso a
// hora local do dispositivo == Lisboa. Guardamos instantes em UTC (ISO 8601) e
// mostramos/editamos na hora local do dispositivo — internamente consistente.

const pad = (n: number) => String(n).padStart(2, '0')

/** Date -> "YYYY-MM-DDTHH:mm" na hora local (para <input type="datetime-local">). */
export function toDatetimeLocalValue(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** Valor de datetime-local (hora local) -> Date (instante). */
export function parseDatetimeLocal(value: string): Date {
  return new Date(value)
}

/** "YYYY-MM-DDTHH:mm" para agora. */
export function nowDatetimeLocalValue(): string {
  return toDatetimeLocalValue(new Date())
}

/** ISO UTC -> valor para datetime-local. */
export function isoToDatetimeLocalValue(iso: string): string {
  return toDatetimeLocalValue(new Date(iso))
}

/** Mês corrente no formato YYYY-MM (hora local). */
export function currentMonth(): string {
  const d = new Date()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`
}

/** Avança/recua um mês sobre uma string YYYY-MM. */
export function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split('-').map(Number)
  const d = new Date(y, m - 1 + delta, 1)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`
}

/** Hora HH:mm de um instante ISO. */
export function formatTimeShort(iso: string): string {
  return new Intl.DateTimeFormat('pt-PT', { hour: '2-digit', minute: '2-digit' }).format(new Date(iso))
}

/** Dia + mês curtos, ex.: "3 jul". */
export function formatDayMonth(iso: string): string {
  return new Intl.DateTimeFormat('pt-PT', { day: 'numeric', month: 'short' }).format(new Date(iso))
}

/** Data + hora, ex.: "3 jul, 09:05". */
export function formatDateTime(iso: string): string {
  return `${formatDayMonth(iso)}, ${formatTimeShort(iso)}`
}

/** Nome do mês + ano a partir de YYYY-MM, ex.: "Julho 2026". */
export function formatMonthLabel(month: string): string {
  const [y, m] = month.split('-').map(Number)
  const label = new Intl.DateTimeFormat('pt-PT', { month: 'long', year: 'numeric' }).format(
    new Date(y, m - 1, 1)
  )
  return label.charAt(0).toUpperCase() + label.slice(1)
}

/** Duração em minutos -> "2h 05" / "45m". */
export function formatDuration(minutes: number): string {
  const total = Math.max(0, Math.round(minutes))
  const h = Math.floor(total / 60)
  const m = total % 60
  if (h === 0) return `${m}m`
  if (m === 0) return `${h}h`
  return `${h}h ${pad(m)}`
}
