import { Router, Request, Response } from 'express'
import { getDb } from '../db/connection'
import { requireAuth, demoReadOnly } from '../middleware/auth'
import { WorkerProfile } from '../types'

const router = Router()
router.use(requireAuth)
router.use(demoReadOnly)

// GET /api/worker
router.get('/', (req: Request, res: Response) => {
  const householdId = req.session.householdId
  const db = getDb()
  const profile = db
    .prepare('SELECT * FROM worker_profile WHERE household_id = ? LIMIT 1')
    .get(householdId) as WorkerProfile | undefined

  if (!profile) {
    return res.status(404).json({ error: 'Perfil da trabalhadora nao encontrado' })
  }

  return res.json(profile)
})

// PUT /api/worker
router.put('/', (req: Request, res: Response) => {
  const householdId = req.session.householdId
  const db = getDb()
  const existing = db
    .prepare('SELECT * FROM worker_profile WHERE household_id = ? LIMIT 1')
    .get(householdId) as WorkerProfile | undefined

  const {
    full_name,
    phone,
    email,
    nif,
    address,
    emergency_contact_name,
    emergency_contact_phone,
    start_date,
  } = req.body

  if (!existing) {
    // Criar novo perfil
    if (!full_name) {
      return res.status(400).json({ error: 'Nome completo e obrigatorio' })
    }

    db.prepare(
      `INSERT INTO worker_profile (household_id, full_name, phone, email, nif, address, emergency_contact_name, emergency_contact_phone, start_date)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      householdId,
      full_name,
      phone || null,
      email || null,
      nif || null,
      address || null,
      emergency_contact_name || null,
      emergency_contact_phone || null,
      start_date || null
    )
  } else {
    // Atualizar perfil existente
    db.prepare(
      `UPDATE worker_profile SET
        full_name = COALESCE(?, full_name),
        phone = ?,
        email = ?,
        nif = ?,
        address = ?,
        emergency_contact_name = ?,
        emergency_contact_phone = ?,
        start_date = ?,
        updated_at = datetime('now')
       WHERE id = ? AND household_id = ?`
    ).run(
      full_name || existing.full_name,
      phone !== undefined ? phone : existing.phone,
      email !== undefined ? email : existing.email,
      nif !== undefined ? nif : existing.nif,
      address !== undefined ? address : existing.address,
      emergency_contact_name !== undefined ? emergency_contact_name : existing.emergency_contact_name,
      emergency_contact_phone !== undefined ? emergency_contact_phone : existing.emergency_contact_phone,
      start_date !== undefined ? start_date : existing.start_date,
      existing.id,
      householdId
    )
  }

  const profile = db
    .prepare('SELECT * FROM worker_profile WHERE household_id = ? LIMIT 1')
    .get(householdId) as WorkerProfile

  return res.json(profile)
})

// GET /api/worker/stats
router.get('/stats', (req: Request, res: Response) => {
  const householdId = req.session.householdId
  const db = getDb()
  const profile = db.prepare('SELECT * FROM worker_profile WHERE household_id = ? LIMIT 1').get(householdId) as WorkerProfile | undefined
  if (!profile) {
    return res.json({ totalSessions: 0, totalHours: 0, monthsActive: 0, currentMonthSessions: 0 })
  }

  const totalSessions = db.prepare('SELECT COUNT(*) as count FROM work_sessions WHERE household_id = ?').get(householdId) as { count: number }
  const totalMinutes = db.prepare('SELECT COALESCE(SUM(duration_minutes * worker_count), 0) as total FROM work_sessions WHERE household_id = ?').get(householdId) as { total: number }

  const now = new Date()
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  const currentMonthSessions = db.prepare(
    "SELECT COUNT(*) as count FROM work_sessions WHERE household_id = ? AND strftime('%Y-%m', date) = ?"
  ).get(householdId, currentMonth) as { count: number }

  let monthsActive = 0
  if (profile.start_date) {
    const start = new Date(profile.start_date)
    monthsActive = (now.getFullYear() - start.getFullYear()) * 12 + (now.getMonth() - start.getMonth())
  }

  return res.json({
    totalSessions: totalSessions.count,
    totalHours: Math.round(totalMinutes.total / 60 * 10) / 10,
    monthsActive,
    currentMonthSessions: currentMonthSessions.count,
  })
})

export default router
