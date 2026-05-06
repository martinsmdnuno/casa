import { Router, Request, Response } from 'express'
import { getDb } from '../db/connection'
import { requireAuth, demoReadOnly } from '../middleware/auth'
import { InsurancePolicy } from '../types'

const router = Router()
router.use(requireAuth)
router.use(demoReadOnly)

// GET /api/insurance
router.get('/', (req: Request, res: Response) => {
  const householdId = req.session.householdId
  const db = getDb()
  const policies = db
    .prepare('SELECT * FROM insurance_policies WHERE household_id = ? ORDER BY coverage_end DESC')
    .all(householdId) as InsurancePolicy[]

  return res.json(policies)
})

// POST /api/insurance
router.post('/', (req: Request, res: Response) => {
  const householdId = req.session.householdId
  const {
    company,
    policy_number,
    coverage_start,
    coverage_end,
    premium,
    payment_frequency,
    renewal_date,
    notes,
  } = req.body

  if (!company || !coverage_start || !coverage_end) {
    return res
      .status(400)
      .json({ error: 'Companhia, data de inicio e data de fim sao obrigatorios' })
  }

  const db = getDb()

  const result = db
    .prepare(
      `INSERT INTO insurance_policies (household_id, company, policy_number, coverage_start, coverage_end, premium, payment_frequency, renewal_date, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      householdId,
      company,
      policy_number || null,
      coverage_start,
      coverage_end,
      premium || null,
      payment_frequency || null,
      renewal_date || null,
      notes || null
    )

  const created = db
    .prepare('SELECT * FROM insurance_policies WHERE id = ?')
    .get(result.lastInsertRowid) as InsurancePolicy

  return res.status(201).json(created)
})

// PUT /api/insurance/:id
router.put('/:id', (req: Request, res: Response) => {
  const { id } = req.params
  const householdId = req.session.householdId
  const db = getDb()

  const existing = db
    .prepare('SELECT * FROM insurance_policies WHERE id = ? AND household_id = ?')
    .get(id, householdId) as InsurancePolicy | undefined

  if (!existing) {
    return res.status(404).json({ error: 'Apolice nao encontrada' })
  }

  const {
    company,
    policy_number,
    coverage_start,
    coverage_end,
    premium,
    payment_frequency,
    renewal_date,
    notes,
  } = req.body

  db.prepare(
    `UPDATE insurance_policies SET
      company = COALESCE(?, company),
      policy_number = ?,
      coverage_start = COALESCE(?, coverage_start),
      coverage_end = COALESCE(?, coverage_end),
      premium = ?,
      payment_frequency = ?,
      renewal_date = ?,
      notes = ?
     WHERE id = ? AND household_id = ?`
  ).run(
    company || existing.company,
    policy_number !== undefined ? policy_number : existing.policy_number,
    coverage_start || existing.coverage_start,
    coverage_end || existing.coverage_end,
    premium !== undefined ? premium : existing.premium,
    payment_frequency !== undefined ? payment_frequency : existing.payment_frequency,
    renewal_date !== undefined ? renewal_date : existing.renewal_date,
    notes !== undefined ? notes : existing.notes,
    id,
    householdId
  )

  const updated = db
    .prepare('SELECT * FROM insurance_policies WHERE id = ?')
    .get(id) as InsurancePolicy

  return res.json(updated)
})

// DELETE /api/insurance/:id
router.delete('/:id', (req: Request, res: Response) => {
  const { id } = req.params
  const householdId = req.session.householdId
  const db = getDb()

  const existing = db
    .prepare('SELECT * FROM insurance_policies WHERE id = ? AND household_id = ?')
    .get(id, householdId) as InsurancePolicy | undefined

  if (!existing) {
    return res.status(404).json({ error: 'Apolice nao encontrada' })
  }

  db.prepare('DELETE FROM insurance_policies WHERE id = ? AND household_id = ?').run(id, householdId)

  return res.json({ message: 'Apolice eliminada', id: Number(id) })
})

export default router
