import { Router, Request, Response } from 'express'
import { getDb } from '../db/connection'
import { requireAuth, demoReadOnly } from '../middleware/auth'
import { ScheduleDefault, ScheduleException } from '../types'

const router = Router()
router.use(requireAuth)
router.use(demoReadOnly)

// GET /api/schedule/defaults
router.get('/defaults', (req: Request, res: Response) => {
  const householdId = req.session.householdId
  const db = getDb()
  const defaults = db
    .prepare('SELECT * FROM schedule_defaults WHERE household_id = ? ORDER BY weekday ASC')
    .all(householdId) as ScheduleDefault[]

  return res.json(defaults)
})

// PUT /api/schedule/defaults
router.put('/defaults', (req: Request, res: Response) => {
  const householdId = req.session.householdId
  const db = getDb()
  // Aceitar tanto um array directo como { schedule: [...] }
  const body = req.body as
    | Array<{ weekday: number; default_hours: number; start_time: string; end_time: string }>
    | { schedule?: Array<{ weekday: number; default_hours: number; start_time: string; end_time: string }> }
  const defaults = Array.isArray(body) ? body : body?.schedule

  if (!Array.isArray(defaults)) {
    return res.status(400).json({ error: 'Dados devem ser um array de horarios' })
  }

  const deleteAll = db.prepare('DELETE FROM schedule_defaults WHERE household_id = ?')
  const insert = db.prepare(
    'INSERT INTO schedule_defaults (household_id, weekday, default_hours, start_time, end_time) VALUES (?, ?, ?, ?, ?)'
  )

  db.transaction(() => {
    deleteAll.run(householdId)
    for (const d of defaults) {
      if (
        d.weekday === undefined ||
        d.weekday < 0 ||
        d.weekday > 6 ||
        !d.start_time ||
        !d.end_time ||
        !d.default_hours
      ) {
        throw new Error('Dados de horario invalidos')
      }
      insert.run(householdId, d.weekday, d.default_hours, d.start_time, d.end_time)
    }
  })()

  const updated = db
    .prepare('SELECT * FROM schedule_defaults WHERE household_id = ? ORDER BY weekday ASC')
    .all(householdId) as ScheduleDefault[]

  return res.json(updated)
})

// GET /api/schedule/exceptions?month=YYYY-MM
router.get('/exceptions', (req: Request, res: Response) => {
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

  const exceptions = db
    .prepare(
      'SELECT * FROM schedule_exceptions WHERE household_id = ? AND date >= ? AND date <= ? ORDER BY date ASC'
    )
    .all(householdId, startDate, endDate) as ScheduleException[]

  return res.json(exceptions)
})

// POST /api/schedule/exceptions
router.post('/exceptions', (req: Request, res: Response) => {
  const { date, type, reason, moved_to_date } = req.body
  const householdId = req.session.householdId

  if (!date || !type) {
    return res.status(400).json({ error: 'Data e tipo sao obrigatorios' })
  }

  if (!['cancelled', 'added', 'moved'].includes(type)) {
    return res
      .status(400)
      .json({ error: 'Tipo deve ser cancelled, added ou moved' })
  }

  if (type === 'moved' && !moved_to_date) {
    return res
      .status(400)
      .json({ error: 'Data de destino e obrigatoria para excecoes do tipo moved' })
  }

  const db = getDb()

  const result = db
    .prepare(
      `INSERT INTO schedule_exceptions (household_id, date, type, reason, moved_to_date, created_by_user_id)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run(householdId, date, type, reason || null, moved_to_date || null, req.session.userId)

  const created = db
    .prepare('SELECT * FROM schedule_exceptions WHERE id = ?')
    .get(result.lastInsertRowid) as ScheduleException

  return res.status(201).json(created)
})

// DELETE /api/schedule/exceptions/:id
router.delete('/exceptions/:id', (req: Request, res: Response) => {
  const { id } = req.params
  const householdId = req.session.householdId
  const db = getDb()

  const existing = db
    .prepare('SELECT * FROM schedule_exceptions WHERE id = ? AND household_id = ?')
    .get(id, householdId) as ScheduleException | undefined

  if (!existing) {
    return res.status(404).json({ error: 'Excecao nao encontrada' })
  }

  db.prepare('DELETE FROM schedule_exceptions WHERE id = ? AND household_id = ?').run(id, householdId)

  return res.json({ message: 'Excecao eliminada', id: Number(id) })
})

export default router
