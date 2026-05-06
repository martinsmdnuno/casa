import { Router, Request, Response } from 'express'
import { getDb } from '../db/connection'
import { requireAuth } from '../middleware/auth'
import {
  calculateMonthlyPayment,
  getOrCreateMonthlyPayment,
} from '../services/payment.service'
import { WorkerProfile, WorkSession } from '../types'

const router = Router()
router.use(requireAuth)

// GET /api/dashboard/summary
router.get('/summary', (req: Request, res: Response) => {
  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth() + 1
  const householdId = req.session.householdId

  const db = getDb()

  // Calcular pagamento mensal
  const calculation = calculateMonthlyPayment(year, month, householdId!)
  const payment = getOrCreateMonthlyPayment(year, month, householdId!)

  // Buscar perfil da trabalhadora
  const worker = db
    .prepare('SELECT * FROM worker_profile WHERE household_id = ? LIMIT 1')
    .get(householdId) as WorkerProfile | undefined

  // Nomes dos meses em PT
  const monthNames = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
  ]

  // Sessoes recentes (ultimas 5)
  const monthStr = String(month).padStart(2, '0')
  const startDate = `${year}-${monthStr}-01`
  const lastDay = new Date(year, month, 0).getDate()
  const endDate = `${year}-${monthStr}-${String(lastDay).padStart(2, '0')}`

  const recentSessions = db
    .prepare(
      'SELECT * FROM work_sessions WHERE household_id = ? AND date >= ? AND date <= ? ORDER BY date DESC, start_time DESC LIMIT 5'
    )
    .all(householdId, startDate, endDate) as WorkSession[]

  // Todas as datas com sessoes (para o mini-calendario)
  const loggedDates = db
    .prepare(
      'SELECT DISTINCT date FROM work_sessions WHERE household_id = ? AND date >= ? AND date <= ?'
    )
    .all(householdId, startDate, endDate) as { date: string }[]

  // Mes anterior para comparacao de tendencia
  const prevMonth = month === 1 ? 12 : month - 1
  const prevYear = month === 1 ? year - 1 : year
  const prevCalculation = calculateMonthlyPayment(prevYear, prevMonth, householdId!)

  return res.json({
    monthName: monthNames[month - 1],
    year,
    month,
    totalAmount: calculation.totalAmount,
    totalMinutes: calculation.totalMinutes,
    totalHours: Math.round((calculation.totalMinutes / 60) * 100) / 100,
    sessionCount: calculation.sessions.length,
    paymentStatus: payment.status,
    paymentDueDate: payment.due_date,
    recentSessions,
    loggedDates: loggedDates.map((d) => d.date),
    worker: worker
      ? { name: worker.full_name, phone: worker.phone }
      : null,
    previousMonth: {
      totalMinutes: prevCalculation.totalMinutes,
      totalHours: Math.round((prevCalculation.totalMinutes / 60) * 100) / 100,
      totalAmount: prevCalculation.totalAmount,
    },
  })
})

export default router
