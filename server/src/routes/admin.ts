import { Router, Request, Response } from 'express'
import { getDb } from '../db/connection'
import { requireAuth, requireSuperAdmin } from '../middleware/auth'

const router = Router()
router.use(requireAuth)

// GET /api/admin/analytics - super admin only
router.get('/analytics', requireSuperAdmin, (req: Request, res: Response) => {
  const db = getDb()

  const totalHouseholds = db.prepare(
    'SELECT COUNT(*) as count FROM households WHERE is_demo = 0'
  ).get() as { count: number }

  const totalUsers = db.prepare(
    'SELECT COUNT(*) as count FROM users WHERE household_id IN (SELECT id FROM households WHERE is_demo = 0)'
  ).get() as { count: number }

  const now = new Date()
  const monthStr = String(now.getMonth() + 1).padStart(2, '0')
  const currentMonth = `${now.getFullYear()}-${monthStr}`

  const activeThisMonth = db.prepare(
    `SELECT COUNT(DISTINCT household_id) as count FROM work_sessions
     WHERE strftime('%Y-%m', date) = ?
     AND household_id IN (SELECT id FROM households WHERE is_demo = 0)`
  ).get(currentMonth) as { count: number }

  const totalSessions = db.prepare(
    'SELECT COUNT(*) as count FROM work_sessions WHERE household_id IN (SELECT id FROM households WHERE is_demo = 0)'
  ).get() as { count: number }

  const totalMinutes = db.prepare(
    'SELECT COALESCE(SUM(duration_minutes), 0) as total FROM work_sessions WHERE household_id IN (SELECT id FROM households WHERE is_demo = 0)'
  ).get() as { total: number }

  const recentHouseholds = db.prepare(
    'SELECT id, name, created_at FROM households WHERE is_demo = 0 ORDER BY created_at DESC LIMIT 10'
  ).all() as Array<{ id: number; name: string; created_at: string }>

  const topPages = db.prepare(
    `SELECT path, COUNT(*) as views FROM page_views
     WHERE household_id IN (SELECT id FROM households WHERE is_demo = 0) OR household_id IS NULL
     GROUP BY path ORDER BY views DESC LIMIT 10`
  ).all() as Array<{ path: string; views: number }>

  return res.json({
    totalHouseholds: totalHouseholds.count,
    totalUsers: totalUsers.count,
    activeThisMonth: activeThisMonth.count,
    totalSessions: totalSessions.count,
    totalHours: Math.round(totalMinutes.total / 60 * 10) / 10,
    recentHouseholds,
    topPages,
  })
})

// POST /api/admin/pageview - accessible to all authenticated users
router.post('/pageview', (req: Request, res: Response) => {
  const { path } = req.body
  if (!path || typeof path !== 'string') return res.status(400).json({ error: 'path obrigatorio' })

  const db = getDb()
  db.prepare(
    'INSERT INTO page_views (household_id, user_id, path) VALUES (?, ?, ?)'
  ).run(req.session.householdId || null, req.session.userId || null, path)

  return res.json({ ok: true })
})

export default router
