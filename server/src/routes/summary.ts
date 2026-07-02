import { Router, Request, Response } from 'express'
import { getDb } from '../db/connection'
import { requireAuth } from '../middleware/auth'
import { getSettings } from '../lib/settings'
import { durationMinutes, personHours, sessionAmount, lisbonYearMonth } from '../lib/calc'
import { Session, MonthSummary } from '../types'

const router = Router()
router.use(requireAuth)

function currentLisbonMonth(): string {
  return lisbonYearMonth(new Date().toISOString())
}

function summarizeMonth(month: string): MonthSummary {
  const db = getDb()
  const { round_minutes, hourly_rate } = getSettings()

  const [y, m] = month.split('-').map(Number)
  const from = new Date(Date.UTC(y, m - 1, 1)).toISOString().slice(0, 10)
  const toDate = new Date(Date.UTC(y, m, 2)).toISOString().slice(0, 10)

  const rows = (
    db
      .prepare('SELECT * FROM sessions WHERE check_in >= ? AND check_in < ?')
      .all(`${from}T00:00:00.000Z`, `${toDate}T00:00:00.000Z`) as Session[]
  ).filter((s) => lisbonYearMonth(s.check_in) === month)

  let hours = 0
  let amount = 0
  let open = 0
  for (const s of rows) {
    if (!s.check_out) {
      open++
      continue
    }
    const raw = durationMinutes(s.check_in, s.check_out)
    hours += personHours(raw, s.num_people, round_minutes)
    amount += sessionAmount(raw, s.num_people, hourly_rate, round_minutes)
  }

  return {
    month,
    session_count: rows.length,
    open_session_count: open,
    person_hours: hours,
    amount,
    rate: hourly_rate,
  }
}

// GET /api/summary?month=YYYY-MM (por omissão, mês corrente em Lisboa)
router.get('/', (req: Request, res: Response) => {
  const month = typeof req.query.month === 'string' ? req.query.month : currentLisbonMonth()
  if (!/^\d{4}-\d{2}$/.test(month)) {
    return res.status(400).json({ error: 'Parametro month invalido (YYYY-MM)' })
  }
  return res.json(summarizeMonth(month))
})

export default router
