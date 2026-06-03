import { Router, Request, Response } from 'express'
import { getDb } from '../db/connection'
import { requireAuth } from '../middleware/auth'
import { getPortugueseHolidays, getHolidayName } from '../services/holidays.service'
import { getLastBusinessDay } from '../services/businessDay.service'
import { calculateMonthlyPayment, getOrCreateMonthlyPayment, DEFAULT_WORKER_COUNT } from '../services/payment.service'
import {
  WorkSession,
  ScheduleDefault,
  ScheduleException,
  CalendarDay,
  CalendarMonth,
} from '../types'

const router = Router()
router.use(requireAuth)

// GET /api/calendar/:year/:month
router.get('/:year/:month', (req: Request, res: Response) => {
  const year = parseInt(req.params.year, 10)
  const month = parseInt(req.params.month, 10)
  const householdId = req.session.householdId

  if (isNaN(year) || isNaN(month) || month < 1 || month > 12) {
    return res.status(400).json({ error: 'Ano e mes invalidos' })
  }

  const db = getDb()
  const monthStr = String(month).padStart(2, '0')
  const startDate = `${year}-${monthStr}-01`
  const lastDay = new Date(year, month, 0).getDate()
  const endDate = `${year}-${monthStr}-${String(lastDay).padStart(2, '0')}`

  // Buscar dados necessarios
  const scheduleDefaults = db
    .prepare('SELECT * FROM schedule_defaults WHERE household_id = ?')
    .all(householdId) as ScheduleDefault[]

  const scheduledWeekdays = new Set(scheduleDefaults.map((s) => s.weekday))
  const scheduleByWeekday = new Map(scheduleDefaults.map((s) => [s.weekday, s]))

  const sessions = db
    .prepare(
      'SELECT * FROM work_sessions WHERE household_id = ? AND date >= ? AND date <= ? ORDER BY date ASC'
    )
    .all(householdId, startDate, endDate) as WorkSession[]

  const sessionsByDate = new Map<string, WorkSession>()
  for (const s of sessions) {
    sessionsByDate.set(s.date, s)
  }

  const exceptions = db
    .prepare(
      'SELECT * FROM schedule_exceptions WHERE household_id = ? AND date >= ? AND date <= ? ORDER BY date ASC'
    )
    .all(householdId, startDate, endDate) as ScheduleException[]

  const exceptionsByDate = new Map<string, ScheduleException>()
  for (const e of exceptions) {
    exceptionsByDate.set(e.date, e)
  }

  // Dates que foram adicionadas por excecoes do tipo 'added' ou destino de 'moved'
  const addedDates = new Set<string>()
  for (const e of exceptions) {
    if (e.type === 'added') {
      addedDates.add(e.date)
    }
    if (e.type === 'moved' && e.moved_to_date) {
      addedDates.add(e.moved_to_date)
    }
  }

  const holidays = getPortugueseHolidays(year)
  const holidayDates = new Set(holidays.map((h) => h.date))

  const today = new Date()
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`

  // Dia de pagamento (ultimo dia util do mes)
  const paymentDay = getLastBusinessDay(year, month)

  // Construir array de dias
  const days: CalendarDay[] = []

  for (let d = 1; d <= lastDay; d++) {
    const dayStr = String(d).padStart(2, '0')
    const dateStr = `${year}-${monthStr}-${dayStr}`
    const dateObj = new Date(year, month - 1, d)
    const dayOfWeek = dateObj.getDay() // 0=Dom, 6=Sab

    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6
    const isHolidayDay = holidayDates.has(dateStr)
    const holidayName = getHolidayName(dateStr)
    const exception = exceptionsByDate.get(dateStr)
    const session = sessionsByDate.get(dateStr) || null

    // Dia agendado por defeito?
    const isDefaultScheduled = scheduledWeekdays.has(dayOfWeek)

    // Cancelado?
    const isCancelled = exception?.type === 'cancelled' || exception?.type === 'moved'
    const cancelReason = isCancelled ? exception?.reason || null : null

    // E dia extra (adicionado por excecao)?
    const isExtra = addedDates.has(dateStr)

    // Agendado = (defeito e nao cancelado) ou extra
    const isScheduled = (isDefaultScheduled && !isCancelled) || isExtra

    const defaultSchedule = scheduleByWeekday.get(dayOfWeek)

    days.push({
      date: dateStr,
      dayOfWeek,
      isToday: dateStr === todayStr,
      isWeekend,
      isHoliday: isHolidayDay,
      holidayName,
      isScheduled,
      isLogged: session !== null,
      session,
      isCancelled,
      cancelReason,
      isExtra,
      isPaymentDay: dateStr === paymentDay,
      exceptionId: exception?.id ?? null,
      scheduledStartTime: defaultSchedule?.start_time ?? null,
      scheduledEndTime: defaultSchedule?.end_time ?? null,
    })
  }

  // Calcular resumo
  const calculation = calculateMonthlyPayment(year, month, householdId!)
  const payment = getOrCreateMonthlyPayment(year, month, householdId!)

  // Horas esperadas (em horas-pessoa, para comparar com as horas registadas):
  // dias agendados * horas por defeito * nº de trabalhadores previsto
  let expectedMinutes = 0
  for (const day of days) {
    if (day.isScheduled) {
      // Encontrar horas padrao para este dia da semana
      const defaults = scheduleDefaults.find((s) => s.weekday === day.dayOfWeek)
      if (defaults) {
        expectedMinutes += defaults.default_hours * 60 * DEFAULT_WORKER_COUNT
      } else {
        // Para dias extra, usar 3h por defeito
        expectedMinutes += 180 * DEFAULT_WORKER_COUNT
      }
    }
  }

  const summary = {
    hoursLogged: Math.round((calculation.totalMinutes / 60) * 100) / 100,
    hoursExpected: Math.round((expectedMinutes / 60) * 100) / 100,
    amountAccrued: calculation.totalAmount,
    paymentDueDate: paymentDay,
    paymentStatus: payment.status,
  }

  const result: CalendarMonth = { days, summary }

  return res.json(result)
})

// GET /api/calendar/upcoming — próxima atividade (agendada ou planeada) nos próximos 90 dias
router.get('/upcoming', (req: Request, res: Response) => {
  const householdId = req.session.householdId
  const db = getDb()

  const today = new Date()
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
  const currentTimeStr = `${String(today.getHours()).padStart(2, '0')}:${String(today.getMinutes()).padStart(2, '0')}`

  // Sessões planeadas: datas futuras, ou hoje mas só se ainda não terminou
  const allPlanned = db.prepare(
    `SELECT date, start_time, end_time FROM work_sessions
     WHERE household_id = ? AND date >= ?
     ORDER BY date ASC`
  ).all(householdId, todayStr) as { date: string; start_time: string; end_time: string }[]

  const nextPlanned = allPlanned.find(s => {
    if (s.date > todayStr) return true               // futuro → sempre conta
    if (s.date === todayStr) {
      // hoje → só conta se ainda não terminou (ou sem hora definida)
      return !s.end_time || s.end_time > currentTimeStr
    }
    return false
  })

  // Próximo dia agendado pelo horário regular (nos próximos 90 dias)
  const scheduleDefaults = db
    .prepare('SELECT * FROM schedule_defaults WHERE household_id = ?')
    .all(householdId) as ScheduleDefault[]
  const scheduledWeekdays = new Set(scheduleDefaults.map((s) => s.weekday))
  const scheduleByWeekday = new Map(scheduleDefaults.map((s) => [s.weekday, s]))

  // Exceções de cancelamento nos próximos 90 dias
  const ninetyDaysLater = new Date(today)
  ninetyDaysLater.setDate(ninetyDaysLater.getDate() + 90)
  const ninetyDaysStr = `${ninetyDaysLater.getFullYear()}-${String(ninetyDaysLater.getMonth() + 1).padStart(2, '0')}-${String(ninetyDaysLater.getDate()).padStart(2, '0')}`

  const exceptions = db.prepare(
    `SELECT * FROM schedule_exceptions WHERE household_id = ? AND date >= ? AND date <= ?`
  ).all(householdId, todayStr, ninetyDaysStr) as ScheduleException[]
  const cancelledDates = new Set(
    exceptions.filter((e) => e.type === 'cancelled' || e.type === 'moved').map((e) => e.date)
  )

  // Sessões já registadas (para excluir dias já confirmados da lista de "agendados")
  const futureSessions = db.prepare(
    `SELECT date FROM work_sessions WHERE household_id = ? AND date >= ? AND date <= ?`
  ).all(householdId, todayStr, ninetyDaysStr) as { date: string }[]
  const loggedDates = new Set(futureSessions.map((s) => s.date))

  let nextScheduled: { date: string; start_time: string | null; end_time: string | null } | undefined
  for (let i = 0; i <= 90; i++) {
    const d = new Date(today)
    d.setDate(d.getDate() + i)
    const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    const dow = d.getDay()

    if (scheduledWeekdays.has(dow) && !cancelledDates.has(dateStr) && !loggedDates.has(dateStr)) {
      const defaults = scheduleByWeekday.get(dow)
      // Se for hoje, só conta se o horário ainda não terminou
      if (dateStr === todayStr && defaults?.end_time && defaults.end_time <= currentTimeStr) {
        continue
      }
      nextScheduled = {
        date: dateStr,
        start_time: defaults?.start_time ?? null,
        end_time: defaults?.end_time ?? null,
      }
      break
    }
  }

  // Escolher o mais próximo entre planeado e agendado
  let result = null
  if (nextPlanned && nextScheduled) {
    result = nextPlanned.date <= nextScheduled.date
      ? { date: nextPlanned.date, type: 'planned', start_time: nextPlanned.start_time, end_time: nextPlanned.end_time }
      : { date: nextScheduled.date, type: 'scheduled', start_time: nextScheduled.start_time, end_time: nextScheduled.end_time }
  } else if (nextPlanned) {
    result = { date: nextPlanned.date, type: 'planned', start_time: nextPlanned.start_time, end_time: nextPlanned.end_time }
  } else if (nextScheduled) {
    result = { date: nextScheduled.date, type: 'scheduled', start_time: nextScheduled.start_time, end_time: nextScheduled.end_time }
  }

  return res.json(result)
})

export default router
