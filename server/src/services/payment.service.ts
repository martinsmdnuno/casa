import { getDb } from '../db/connection'
import { getLastBusinessDay } from './businessDay.service'
import { WorkSession, PaymentCalculation, MonthlyPayment } from '../types'

/**
 * Número de trabalhadores assumido por defeito numa sessão de limpeza.
 * As horas e o custo são multiplicados pelo nº de pessoas presentes
 * (horas-pessoa). Usado também para estimar horas previstas no calendário.
 */
export const DEFAULT_WORKER_COUNT = 2

/**
 * Calcula o pagamento mensal baseado nas sessoes de trabalho e tarifas aplicaveis
 */
export function calculateMonthlyPayment(
  year: number,
  month: number,
  householdId: number
): PaymentCalculation {
  const db = getDb()

  // Formato YYYY-MM-DD para inicio e fim do mes
  const monthStr = String(month).padStart(2, '0')
  const startDate = `${year}-${monthStr}-01`
  // Ultimo dia do mes
  const lastDay = new Date(year, month, 0).getDate()
  const endDate = `${year}-${monthStr}-${String(lastDay).padStart(2, '0')}`

  // Buscar sessoes do mes
  const sessions = db
    .prepare(
      'SELECT * FROM work_sessions WHERE household_id = ? AND date >= ? AND date <= ? ORDER BY date ASC'
    )
    .all(householdId, startDate, endDate) as WorkSession[]

  // Buscar todas as tarifas aplicaveis
  const rates = db
    .prepare(
      'SELECT rate, effective_from FROM rate_history WHERE household_id = ? ORDER BY effective_from ASC'
    )
    .all(householdId) as { rate: number; effective_from: string }[]

  let totalMinutes = 0
  let totalAmount = 0

  for (const session of sessions) {
    // Horas-pessoa: duração × nº de trabalhadores presentes na sessão
    const workers = session.worker_count || 1
    const billableMinutes = session.duration_minutes * workers
    totalMinutes += billableMinutes

    // Encontrar tarifa aplicavel para esta data de sessao
    // A tarifa com effective_from <= session.date mais recente
    let applicableRate = 0
    for (const r of rates) {
      if (r.effective_from <= session.date) {
        applicableRate = r.rate
      } else {
        break
      }
    }

    const hours = billableMinutes / 60
    totalAmount += hours * applicableRate
  }

  return {
    totalMinutes,
    totalAmount: Math.round(totalAmount * 100) / 100,
    sessions,
    rates,
  }
}

/**
 * Obtem ou cria o registo de pagamento mensal (upsert)
 */
export function getOrCreateMonthlyPayment(
  year: number,
  month: number,
  householdId: number
): MonthlyPayment {
  const db = getDb()

  // Verificar se ja existe
  let payment = db
    .prepare('SELECT * FROM monthly_payments WHERE household_id = ? AND year = ? AND month = ?')
    .get(householdId, year, month) as MonthlyPayment | undefined

  const calculation = calculateMonthlyPayment(year, month, householdId)
  const dueDate = getLastBusinessDay(year, month)

  if (payment) {
    // Atualizar valores calculados (exceto se ja pago, manter o montante original)
    if (payment.status !== 'paid') {
      db.prepare(
        `UPDATE monthly_payments
         SET total_hours_minutes = ?, total_amount = ?, due_date = ?, updated_at = datetime('now')
         WHERE household_id = ? AND year = ? AND month = ?`
      ).run(calculation.totalMinutes, calculation.totalAmount, dueDate, householdId, year, month)

      payment = db
        .prepare('SELECT * FROM monthly_payments WHERE household_id = ? AND year = ? AND month = ?')
        .get(householdId, year, month) as MonthlyPayment
    }
  } else {
    // Criar novo registo
    db.prepare(
      `INSERT INTO monthly_payments (household_id, year, month, total_hours_minutes, total_amount, due_date)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(householdId, year, month, calculation.totalMinutes, calculation.totalAmount, dueDate)

    payment = db
      .prepare('SELECT * FROM monthly_payments WHERE household_id = ? AND year = ? AND month = ?')
      .get(householdId, year, month) as MonthlyPayment
  }

  return payment
}
