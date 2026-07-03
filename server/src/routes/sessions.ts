import { Router, Request, Response } from 'express'
import { getDb } from '../db/connection'
import { requireAuth } from '../middleware/auth'
import { getSettings } from '../lib/settings'
import { durationMinutes, roundMinutes, personHours, sessionAmount, lisbonYearMonth } from '../lib/calc'
import { Session, SessionWithTotals } from '../types'

const router = Router()
router.use(requireAuth)

// Valida uma string como instante ISO 8601.
function isValidIso(value: unknown): value is string {
  return typeof value === 'string' && !Number.isNaN(new Date(value).getTime())
}

// Normaliza nº de pessoas para inteiro >= 1 (limite superior generoso).
function normalizePeople(value: unknown, fallback = 1): number | null {
  if (value === undefined || value === null) return fallback
  const n = Math.trunc(Number(value))
  if (!Number.isInteger(n) || n < 1 || n > 20) return null
  return n
}

// Enriquece uma sessão com duração arredondada, horas-pessoa e valor.
function withTotals(s: Session): SessionWithTotals {
  const { round_minutes, hourly_rate } = getSettings()
  if (!s.check_out) {
    return { ...s, duration_minutes: 0, person_hours: 0, amount: 0 }
  }
  const raw = durationMinutes(s.check_in, s.check_out)
  return {
    ...s,
    duration_minutes: roundMinutes(raw, round_minutes),
    person_hours: personHours(raw, s.num_people, round_minutes),
    amount: sessionAmount(raw, s.num_people, hourly_rate, round_minutes),
  }
}

// GET /api/sessions/open - sessão atualmente aberta (ou null)
router.get('/open', (_req: Request, res: Response) => {
  const db = getDb()
  const open = db
    .prepare('SELECT * FROM sessions WHERE check_out IS NULL ORDER BY check_in DESC LIMIT 1')
    .get() as Session | undefined
  return res.json(open ? withTotals(open) : null)
})

// GET /api/sessions?month=YYYY-MM - visitas cujo check-in (hora de Lisboa) é nesse mês
router.get('/', (req: Request, res: Response) => {
  const { month } = req.query
  if (!month || typeof month !== 'string' || !/^\d{4}-\d{2}$/.test(month)) {
    return res.status(400).json({ error: 'Parametro month obrigatorio no formato YYYY-MM' })
  }

  const db = getDb()
  // Janela UTC generosa (± 1 dia cobre qualquer offset de Lisboa) e filtro exato em JS.
  const [y, m] = month.split('-').map(Number)
  const from = new Date(Date.UTC(y, m - 1, 0)).toISOString().slice(0, 10)
  const toDate = new Date(Date.UTC(y, m, 2)).toISOString().slice(0, 10)

  const rows = db
    .prepare('SELECT * FROM sessions WHERE check_in >= ? AND check_in < ? ORDER BY check_in DESC')
    .all(`${from}T00:00:00.000Z`, `${toDate}T00:00:00.000Z`) as Session[]

  const inMonth = rows
    .filter((s) => lisbonYearMonth(s.check_in) === month)
    .map(withTotals)

  return res.json(inMonth)
})

// POST /api/sessions - criar visita
// { check_in?, check_out?, num_people?, note? }. Sem check_out => sessão aberta ("Chegaram").
router.post('/', (req: Request, res: Response) => {
  const { check_in, check_out, num_people, note } = req.body as {
    check_in?: string
    check_out?: string | null
    num_people?: number
    note?: string
  }

  const checkIn = check_in ?? new Date().toISOString()
  if (!isValidIso(checkIn)) {
    return res.status(400).json({ error: 'check_in inválido' })
  }
  if (check_out != null && !isValidIso(check_out)) {
    return res.status(400).json({ error: 'check_out inválido' })
  }
  if (check_out != null && new Date(check_out).getTime() <= new Date(checkIn).getTime()) {
    return res.status(400).json({ error: 'A hora de saída deve ser posterior à de entrada' })
  }

  const people = normalizePeople(num_people)
  if (people === null) {
    return res.status(400).json({ error: 'Numero de pessoas invalido' })
  }

  const db = getDb()

  // Impedir duas sessões abertas em simultâneo.
  if (check_out == null) {
    const open = db.prepare('SELECT id FROM sessions WHERE check_out IS NULL LIMIT 1').get()
    if (open) {
      return res.status(409).json({ error: 'Já existe uma visita em curso' })
    }
  }

  const result = db
    .prepare(
      'INSERT INTO sessions (check_in, check_out, num_people, note) VALUES (?, ?, ?, ?)'
    )
    .run(checkIn, check_out ?? null, people, note?.trim() || null)

  const created = db
    .prepare('SELECT * FROM sessions WHERE id = ?')
    .get(result.lastInsertRowid) as Session
  return res.status(201).json(withTotals(created))
})

// PUT /api/sessions/:id - editar qualquer campo (corrigir esquecimentos, fechar sessão)
router.put('/:id', (req: Request, res: Response) => {
  const id = Number(req.params.id)
  const db = getDb()
  const existing = db.prepare('SELECT * FROM sessions WHERE id = ?').get(id) as Session | undefined
  if (!existing) {
    return res.status(404).json({ error: 'Visita nao encontrada' })
  }

  const { check_in, check_out, num_people, note } = req.body as {
    check_in?: string
    check_out?: string | null
    num_people?: number
    note?: string | null
  }

  const newCheckIn = check_in ?? existing.check_in
  const newCheckOut = check_out === undefined ? existing.check_out : check_out

  if (!isValidIso(newCheckIn)) {
    return res.status(400).json({ error: 'check_in inválido' })
  }
  if (newCheckOut != null && !isValidIso(newCheckOut)) {
    return res.status(400).json({ error: 'check_out inválido' })
  }
  if (newCheckOut != null && new Date(newCheckOut).getTime() <= new Date(newCheckIn).getTime()) {
    return res.status(400).json({ error: 'A hora de saída deve ser posterior à de entrada' })
  }

  let people = existing.num_people
  if (num_people !== undefined) {
    const p = normalizePeople(num_people)
    if (p === null) return res.status(400).json({ error: 'Numero de pessoas invalido' })
    people = p
  }

  const newNote = note === undefined ? existing.note : note?.trim() || null

  db.prepare(
    `UPDATE sessions SET check_in = ?, check_out = ?, num_people = ?, note = ?,
       updated_at = datetime('now') WHERE id = ?`
  ).run(newCheckIn, newCheckOut, people, newNote, id)

  const updated = db.prepare('SELECT * FROM sessions WHERE id = ?').get(id) as Session
  return res.json(withTotals(updated))
})

// POST /api/sessions/:id/checkout - fechar a visita ("Saíram")
router.post('/:id/checkout', (req: Request, res: Response) => {
  const id = Number(req.params.id)
  const db = getDb()
  const existing = db.prepare('SELECT * FROM sessions WHERE id = ?').get(id) as Session | undefined
  if (!existing) {
    return res.status(404).json({ error: 'Visita nao encontrada' })
  }

  const checkOut = (req.body?.check_out as string) ?? new Date().toISOString()
  if (!isValidIso(checkOut)) {
    return res.status(400).json({ error: 'check_out inválido' })
  }
  if (new Date(checkOut).getTime() <= new Date(existing.check_in).getTime()) {
    return res.status(400).json({ error: 'A hora de saída deve ser posterior à de entrada' })
  }

  db.prepare(
    "UPDATE sessions SET check_out = ?, updated_at = datetime('now') WHERE id = ?"
  ).run(checkOut, id)

  const updated = db.prepare('SELECT * FROM sessions WHERE id = ?').get(id) as Session
  return res.json(withTotals(updated))
})

// DELETE /api/sessions/:id
router.delete('/:id', (req: Request, res: Response) => {
  const id = Number(req.params.id)
  const db = getDb()
  const result = db.prepare('DELETE FROM sessions WHERE id = ?').run(id)
  if (result.changes === 0) {
    return res.status(404).json({ error: 'Visita nao encontrada' })
  }
  return res.status(204).end()
})

export default router
