import { Router, Request, Response } from 'express'
import crypto from 'crypto'
import { getDb } from '../db/connection'
import { requireAuth } from '../middleware/auth'
import { WorkSession, ScheduleDefault, ScheduleException } from '../types'

const router = Router()

// ── Token helpers ───────────────────────────────────────────────

function generateToken(householdId: number): string {
  const secret = process.env.SESSION_SECRET || 'casa-app-secret-change-me'
  return crypto.createHmac('sha256', secret).update(String(householdId)).digest('hex')
}

function resolveHouseholdFromToken(token: string): number | null {
  const db = getDb()
  const households = db.prepare(
    'SELECT id FROM households WHERE is_demo = 0'
  ).all() as { id: number }[]

  for (const h of households) {
    if (generateToken(h.id) === token) return h.id
  }
  return null
}

// ── ICS helpers ─────────────────────────────────────────────────

function toIcsDateTime(date: string, time: string): string {
  // 'YYYY-MM-DD' + 'HH:MM' → '20260330T090000'
  return date.replace(/-/g, '') + 'T' + time.replace(':', '') + '00'
}

function nowStamp(): string {
  return new Date().toISOString().replace(/[-:.]/g, '').slice(0, 15) + 'Z'
}

function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return m > 0 ? `${h}h ${m}min` : `${h}h`
}

function buildIcs(householdId: number): string {
  const db = getDb()
  const dtstamp = nowStamp()

  // Fetch household name
  const household = db.prepare('SELECT name FROM households WHERE id = ?').get(householdId) as { name: string }
  const calName = household?.name || 'Casa Limpezas'

  // Fetch all logged sessions
  const sessions = db.prepare(
    'SELECT * FROM work_sessions WHERE household_id = ? ORDER BY date ASC'
  ).all(householdId) as WorkSession[]

  // Fetch schedule defaults
  const scheduleDefaults = db.prepare(
    'SELECT * FROM schedule_defaults WHERE household_id = ?'
  ).all(householdId) as ScheduleDefault[]
  const scheduledWeekdays = new Set(scheduleDefaults.map((s) => s.weekday))
  const scheduleByWeekday = new Map(scheduleDefaults.map((s) => [s.weekday, s]))

  // Fetch cancellations in next 180 days
  const today = new Date()
  const endDate = new Date(today)
  endDate.setDate(endDate.getDate() + 180)
  const todayStr = today.toISOString().slice(0, 10)
  const endStr = endDate.toISOString().slice(0, 10)

  const exceptions = db.prepare(
    `SELECT * FROM schedule_exceptions WHERE household_id = ? AND date >= ? AND date <= ?`
  ).all(householdId, todayStr, endStr) as ScheduleException[]
  const cancelledDates = new Set(
    exceptions
      .filter((e) => e.type === 'cancelled' || e.type === 'moved')
      .map((e) => e.date)
  )

  // Logged dates (to skip in tentative section)
  const loggedDates = new Set(sessions.map((s) => s.date))

  const lines: string[] = []

  lines.push('BEGIN:VCALENDAR')
  lines.push('VERSION:2.0')
  lines.push('PRODID:-//Casa Limpezas//Calendar//PT')
  lines.push('CALSCALE:GREGORIAN')
  lines.push('METHOD:PUBLISH')
  lines.push(`X-WR-CALNAME:${calName}`)
  lines.push('X-WR-TIMEZONE:Europe/Lisbon')

  // ── Confirmed events (logged sessions) ──────────────────────
  for (const s of sessions) {
    const desc = s.notes
      ? s.notes
      : formatDuration(s.duration_minutes)

    lines.push('BEGIN:VEVENT')
    lines.push(`UID:session-${s.id}@casalimpezas`)
    lines.push(`DTSTAMP:${dtstamp}`)
    lines.push(`DTSTART;TZID=Europe/Lisbon:${toIcsDateTime(s.date, s.start_time)}`)
    lines.push(`DTEND;TZID=Europe/Lisbon:${toIcsDateTime(s.date, s.end_time)}`)
    lines.push('SUMMARY:Sessão de limpeza')
    lines.push(`DESCRIPTION:${desc}`)
    lines.push('STATUS:CONFIRMED')
    lines.push('END:VEVENT')
  }

  // ── Tentative events (upcoming scheduled days) ───────────────
  if (scheduledWeekdays.size > 0) {
    for (let i = 0; i <= 180; i++) {
      const d = new Date(today)
      d.setDate(d.getDate() + i)
      const dateStr = d.toISOString().slice(0, 10)
      const dow = d.getDay()

      if (!scheduledWeekdays.has(dow)) continue
      if (cancelledDates.has(dateStr)) continue
      if (loggedDates.has(dateStr)) continue

      const defaults = scheduleByWeekday.get(dow)
      if (!defaults) continue

      lines.push('BEGIN:VEVENT')
      lines.push(`UID:scheduled-${dateStr.replace(/-/g, '')}@casalimpezas`)
      lines.push(`DTSTAMP:${dtstamp}`)
      lines.push(`DTSTART;TZID=Europe/Lisbon:${toIcsDateTime(dateStr, defaults.start_time)}`)
      lines.push(`DTEND;TZID=Europe/Lisbon:${toIcsDateTime(dateStr, defaults.end_time)}`)
      lines.push('SUMMARY:Sessão de limpeza')
      lines.push('DESCRIPTION:Sessão agendada')
      lines.push('STATUS:TENTATIVE')
      lines.push('END:VEVENT')
    }
  }

  lines.push('END:VCALENDAR')

  return lines.join('\r\n') + '\r\n'
}

// ── Routes ───────────────────────────────────────────────────────

// GET /api/feed/token — autenticado, devolve token para construir URL do feed
// DEVE estar declarado ANTES de /:tokenParam.ics para Express não confundir
router.get('/token', requireAuth, (req: Request, res: Response) => {
  const householdId = req.session.householdId!
  const db = getDb()

  const household = db.prepare(
    'SELECT is_demo FROM households WHERE id = ?'
  ).get(householdId) as { is_demo: number } | undefined

  if (!household || household.is_demo) {
    return res.status(403).json({ error: 'Indisponível no modo demonstração' })
  }

  const token = generateToken(householdId)
  return res.json({ token })
})

// GET /api/feed/:token.ics — público, sem sessão, autenticado por token
router.get('/:tokenParam.ics', (req: Request, res: Response) => {
  const token = req.params.tokenParam
  const householdId = resolveHouseholdFromToken(token)

  if (!householdId) {
    return res.status(404).send('Not found')
  }

  try {
    const ics = buildIcs(householdId)
    res.setHeader('Content-Type', 'text/calendar; charset=utf-8')
    res.setHeader('Content-Disposition', 'inline; filename="casalimpezas.ics"')
    res.setHeader('Cache-Control', 'no-cache, no-store')
    return res.send(ics)
  } catch {
    return res.status(500).send('Erro ao gerar calendário')
  }
})

export default router
