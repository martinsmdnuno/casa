import { Holiday } from '../types'

/**
 * Calcula a data da Pascoa usando o algoritmo Anonimo Gregoriano
 */
function calculateEaster(year: number): Date {
  const a = year % 19
  const b = Math.floor(year / 100)
  const c = year % 100
  const d = Math.floor(b / 4)
  const e = b % 4
  const f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4)
  const k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const month = Math.floor((h + l - 7 * m + 114) / 31)
  const day = ((h + l - 7 * m + 114) % 31) + 1

  return new Date(year, month - 1, day)
}

/**
 * Adiciona dias a uma data
 */
function addDays(date: Date, days: number): Date {
  const result = new Date(date)
  result.setDate(result.getDate() + days)
  return result
}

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
 * Retorna todos os feriados portugueses para um dado ano
 */
export function getPortugueseHolidays(year: number): Holiday[] {
  const easter = calculateEaster(year)

  // Feriados fixos
  const fixed: Holiday[] = [
    { date: `${year}-01-01`, name: 'Ano Novo' },
    { date: `${year}-04-25`, name: 'Dia da Liberdade' },
    { date: `${year}-05-01`, name: 'Dia do Trabalhador' },
    { date: `${year}-06-10`, name: 'Dia de Portugal' },
    { date: `${year}-08-15`, name: 'Assuncao de Nossa Senhora' },
    { date: `${year}-10-05`, name: 'Implantacao da Republica' },
    { date: `${year}-11-01`, name: 'Todos os Santos' },
    { date: `${year}-12-01`, name: 'Restauracao da Independencia' },
    { date: `${year}-12-08`, name: 'Imaculada Conceicao' },
    { date: `${year}-12-25`, name: 'Natal' },
  ]

  // Feriados moveis (baseados na Pascoa)
  const moveable: Holiday[] = [
    { date: formatDate(addDays(easter, -2)), name: 'Sexta-feira Santa' },
    { date: formatDate(easter), name: 'Domingo de Pascoa' },
    { date: formatDate(addDays(easter, 60)), name: 'Corpo de Deus' },
  ]

  return [...fixed, ...moveable].sort((a, b) => a.date.localeCompare(b.date))
}

/**
 * Verifica se uma data e feriado
 */
export function isHoliday(dateStr: string): boolean {
  const year = parseInt(dateStr.substring(0, 4), 10)
  const holidays = getPortugueseHolidays(year)
  return holidays.some((h) => h.date === dateStr)
}

/**
 * Retorna o nome do feriado para uma data, ou null se nao for feriado
 */
export function getHolidayName(dateStr: string): string | null {
  const year = parseInt(dateStr.substring(0, 4), 10)
  const holidays = getPortugueseHolidays(year)
  const holiday = holidays.find((h) => h.date === dateStr)
  return holiday ? holiday.name : null
}
