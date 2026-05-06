import { Router, Request, Response } from 'express'
import { getDb } from '../db/connection'
import { requireAuth, demoReadOnly } from '../middleware/auth'
import { Setting, RateHistory, ScheduleDefault } from '../types'

const router = Router()
router.use(requireAuth)
router.use(demoReadOnly)

// GET /api/settings
router.get('/', (req: Request, res: Response) => {
  const householdId = req.session.householdId
  const db = getDb()

  const settings = db.prepare('SELECT * FROM settings WHERE household_id = ?').all(householdId) as Setting[]

  // Tarifa atual
  const currentRate = db
    .prepare('SELECT * FROM rate_history WHERE household_id = ? ORDER BY effective_from DESC LIMIT 1')
    .get(householdId) as RateHistory | undefined

  // Horario padrao
  const scheduleDefaults = db
    .prepare('SELECT * FROM schedule_defaults WHERE household_id = ? ORDER BY weekday ASC')
    .all(householdId) as ScheduleDefault[]

  return res.json({
    settings: settings.reduce(
      (acc, s) => ({ ...acc, [s.key]: s.value }),
      {} as Record<string, string>
    ),
    currentRate: currentRate || null,
    scheduleDefaults,
  })
})

// PUT /api/settings
router.put('/', (req: Request, res: Response) => {
  const householdId = req.session.householdId
  const db = getDb()
  const updates = req.body as Record<string, string>

  const upsert = db.prepare(
    `INSERT INTO settings (household_id, key, value, updated_at)
     VALUES (?, ?, ?, datetime('now'))
     ON CONFLICT(household_id, key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`
  )

  const updateMany = db.transaction((entries: [string, string][]) => {
    for (const [key, value] of entries) {
      upsert.run(householdId, key, value)
    }
  })

  updateMany(Object.entries(updates))

  const settings = db.prepare('SELECT * FROM settings WHERE household_id = ?').all(householdId) as Setting[]

  return res.json(
    settings.reduce(
      (acc, s) => ({ ...acc, [s.key]: s.value }),
      {} as Record<string, string>
    )
  )
})

// PUT /api/settings/rate
router.put('/rate', (req: Request, res: Response) => {
  const householdId = req.session.householdId
  const { rate, effective_from } = req.body

  if (!rate || !effective_from) {
    return res
      .status(400)
      .json({ error: 'Tarifa e data de inicio sao obrigatorios' })
  }

  if (typeof rate !== 'number' || rate <= 0) {
    return res.status(400).json({ error: 'Tarifa deve ser um numero positivo' })
  }

  const db = getDb()

  db.prepare(
    'INSERT INTO rate_history (household_id, rate, effective_from, created_by_user_id) VALUES (?, ?, ?, ?)'
  ).run(householdId, rate, effective_from, req.session.userId)

  const currentRate = db
    .prepare('SELECT * FROM rate_history WHERE household_id = ? ORDER BY effective_from DESC LIMIT 1')
    .get(householdId) as RateHistory

  const rateHistory = db
    .prepare('SELECT * FROM rate_history WHERE household_id = ? ORDER BY effective_from DESC')
    .all(householdId) as RateHistory[]

  return res.json({ currentRate, history: rateHistory })
})

export default router
