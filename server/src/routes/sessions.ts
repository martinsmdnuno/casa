import { Router, Request, Response } from 'express'
import { getDb } from '../db/connection'
import { requireAuth, demoReadOnly } from '../middleware/auth'
import { WorkSession, CreateSessionRequest } from '../types'

const router = Router()
router.use(requireAuth)
router.use(demoReadOnly)

/**
 * Calcula duracao em minutos entre duas horas HH:MM
 */
function calcDurationMinutes(startTime: string, endTime: string): number {
  const [sh, sm] = startTime.split(':').map(Number)
  const [eh, em] = endTime.split(':').map(Number)
  return (eh * 60 + em) - (sh * 60 + sm)
}

// GET /api/sessions?month=YYYY-MM
router.get('/', (req: Request, res: Response) => {
  const { month } = req.query
  const householdId = req.session.householdId

  if (!month || typeof month !== 'string' || !/^\d{4}-\d{2}$/.test(month)) {
    return res.status(400).json({ error: 'Parametro month obrigatorio no formato YYYY-MM' })
  }

  const db = getDb()
  const [year, m] = month.split('-')
  const startDate = `${year}-${m}-01`
  const lastDay = new Date(parseInt(year), parseInt(m), 0).getDate()
  const endDate = `${year}-${m}-${String(lastDay).padStart(2, '0')}`

  const sessions = db
    .prepare(
      'SELECT * FROM work_sessions WHERE household_id = ? AND date >= ? AND date <= ? ORDER BY date ASC, start_time ASC'
    )
    .all(householdId, startDate, endDate) as WorkSession[]

  return res.json(sessions)
})

// POST /api/sessions
router.post('/', (req: Request, res: Response) => {
  const { date, start_time, end_time, worker_count, notes } = req.body as CreateSessionRequest
  const householdId = req.session.householdId

  if (!date || !start_time || !end_time) {
    return res
      .status(400)
      .json({ error: 'Data, hora de inicio e hora de fim sao obrigatorios' })
  }

  const duration_minutes = calcDurationMinutes(start_time, end_time)
  if (duration_minutes <= 0) {
    return res.status(400).json({ error: 'Hora de fim deve ser posterior a hora de inicio' })
  }

  // Nº de trabalhadores na sessão (default 2). Inteiro entre 1 e 10.
  const workerCount =
    worker_count === undefined ? 2 : Math.trunc(Number(worker_count))
  if (!Number.isInteger(workerCount) || workerCount < 1 || workerCount > 10) {
    return res.status(400).json({ error: 'Numero de trabalhadores invalido (1 a 10)' })
  }

  const db = getDb()

  // Verificar se ja existe sessao para esta data (aviso, mas permitir)
  const existing = db
    .prepare('SELECT id FROM work_sessions WHERE household_id = ? AND date = ?')
    .get(householdId, date) as { id: number } | undefined

  const result = db
    .prepare(
      `INSERT INTO work_sessions (household_id, date, start_time, end_time, duration_minutes, worker_count, logged_by_user_id, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(householdId, date, start_time, end_time, duration_minutes, workerCount, req.session.userId, notes || null)

  const created = db
    .prepare('SELECT * FROM work_sessions WHERE id = ?')
    .get(result.lastInsertRowid) as WorkSession

  // Calcular resumo do mes ate a data
  const [year, month] = date.split('-')
  const startDate = `${year}-${month}-01`
  const lastDay = new Date(parseInt(year), parseInt(month), 0).getDate()
  const endDate = `${year}-${month}-${String(lastDay).padStart(2, '0')}`

  const summary = db
    .prepare(
      'SELECT COUNT(*) as count, SUM(duration_minutes * worker_count) as totalMinutes FROM work_sessions WHERE household_id = ? AND date >= ? AND date <= ?'
    )
    .get(householdId, startDate, endDate) as { count: number; totalMinutes: number }

  return res.status(201).json({
    session: created,
    warning: existing ? 'Ja existe uma sessao registada para esta data' : undefined,
    monthSummary: {
      sessionsCount: summary.count,
      totalMinutes: summary.totalMinutes || 0,
      totalHours: Math.round(((summary.totalMinutes || 0) / 60) * 100) / 100,
    },
  })
})

// PUT /api/sessions/:id
router.put('/:id', (req: Request, res: Response) => {
  const { id } = req.params
  const householdId = req.session.householdId
  const { date, start_time, end_time, worker_count, notes } = req.body

  const db = getDb()
  const existing = db
    .prepare('SELECT * FROM work_sessions WHERE id = ? AND household_id = ?')
    .get(id, householdId) as WorkSession | undefined

  if (!existing) {
    return res.status(404).json({ error: 'Sessao nao encontrada' })
  }

  const newStartTime = start_time || existing.start_time
  const newEndTime = end_time || existing.end_time
  const duration_minutes = calcDurationMinutes(newStartTime, newEndTime)

  if (duration_minutes <= 0) {
    return res.status(400).json({ error: 'Hora de fim deve ser posterior a hora de inicio' })
  }

  let workerCount = existing.worker_count
  if (worker_count !== undefined) {
    workerCount = Math.trunc(Number(worker_count))
    if (!Number.isInteger(workerCount) || workerCount < 1 || workerCount > 10) {
      return res.status(400).json({ error: 'Numero de trabalhadores invalido (1 a 10)' })
    }
  }

  db.prepare(
    `UPDATE work_sessions
     SET date = ?, start_time = ?, end_time = ?, duration_minutes = ?, worker_count = ?, notes = ?, updated_at = datetime('now')
     WHERE id = ? AND household_id = ?`
  ).run(
    date || existing.date,
    newStartTime,
    newEndTime,
    duration_minutes,
    workerCount,
    notes !== undefined ? notes : existing.notes,
    id,
    householdId
  )

  const updated = db
    .prepare('SELECT * FROM work_sessions WHERE id = ?')
    .get(id) as WorkSession

  return res.json(updated)
})

// DELETE /api/sessions/:id
router.delete('/:id', (req: Request, res: Response) => {
  const { id } = req.params
  const householdId = req.session.householdId
  const db = getDb()

  const existing = db
    .prepare('SELECT * FROM work_sessions WHERE id = ? AND household_id = ?')
    .get(id, householdId) as WorkSession | undefined

  if (!existing) {
    return res.status(404).json({ error: 'Sessao nao encontrada' })
  }

  db.prepare('DELETE FROM work_sessions WHERE id = ? AND household_id = ?').run(id, householdId)

  return res.json({ message: 'Sessao eliminada', id: Number(id) })
})

export default router
