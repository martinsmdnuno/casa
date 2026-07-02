import { Router, Request, Response } from 'express'
import { getDb } from '../db/connection'
import { requireAuth } from '../middleware/auth'
import { getSettings } from '../lib/settings'

const router = Router()
router.use(requireAuth)

// Chaves editáveis e respetiva validação.
const VALIDATORS: Record<string, (v: unknown) => string | null> = {
  hourly_rate: (v) => {
    const n = Number(v)
    return Number.isFinite(n) && n >= 0 ? String(n) : null
  },
  round_minutes: (v) => {
    const n = Math.trunc(Number(v))
    return Number.isInteger(n) && n >= 1 && n <= 60 ? String(n) : null
  },
}

// GET /api/settings
router.get('/', (_req: Request, res: Response) => {
  return res.json(getSettings())
})

// PUT /api/settings - atualiza chaves permitidas (hourly_rate, round_minutes)
router.put('/', (req: Request, res: Response) => {
  const db = getDb()
  const updates = req.body as Record<string, unknown>

  const upsert = db.prepare(
    `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, datetime('now'))
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`
  )

  const entries: [string, string][] = []
  for (const [key, rawValue] of Object.entries(updates)) {
    const validate = VALIDATORS[key]
    if (!validate) continue // ignora chaves desconhecidas / read-only (calc_mode)
    const value = validate(rawValue)
    if (value === null) {
      return res.status(400).json({ error: `Valor inválido para ${key}` })
    }
    entries.push([key, value])
  }

  const run = db.transaction((rows: [string, string][]) => {
    for (const [key, value] of rows) upsert.run(key, value)
  })
  run(entries)

  return res.json(getSettings())
})

export default router
