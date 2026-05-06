import { isHoliday } from './holidays.service'

/**
 * Formata data como YYYY-MM-DD
 */
function formatDate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/**
 * Verifica se uma data e dia util (nao e fim de semana e nao e feriado)
 */
export function isBusinessDay(dateStr: string): boolean {
  const date = new Date(dateStr + 'T12:00:00')
  const dayOfWeek = date.getDay()

  // 0 = Domingo, 6 = Sabado
  if (dayOfWeek === 0 || dayOfWeek === 6) {
    return false
  }

  // Verificar feriados
  if (isHoliday(dateStr)) {
    return false
  }

  return true
}

/**
 * Retorna o ultimo dia util de um dado mes
 * Caminha para tras a partir do ultimo dia do mes, saltando fins de semana e feriados
 */
export function getLastBusinessDay(year: number, month: number): string {
  // month e 1-indexed (1=Jan, 12=Dez)
  // Criar o ultimo dia do mes
  const lastDay = new Date(year, month, 0) // dia 0 do mes seguinte = ultimo dia deste mes
  let current = new Date(lastDay)

  // Caminhar para tras ate encontrar um dia util
  while (true) {
    const dateStr = formatDate(current)
    if (isBusinessDay(dateStr)) {
      return dateStr
    }
    current.setDate(current.getDate() - 1)

    // Seguranca: nao recuar mais de 10 dias
    if (lastDay.getDate() - current.getDate() > 10) {
      return formatDate(lastDay) // fallback
    }
  }
}
