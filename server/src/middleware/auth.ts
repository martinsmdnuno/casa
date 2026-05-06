import { Request, Response, NextFunction } from 'express'
import { getDb } from '../db/connection'

declare module 'express-session' {
  interface SessionData {
    userId: number
    userName: string
    householdId: number
    isDemo: boolean
    isSuperAdmin: boolean
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.session.userId) {
    return res.status(401).json({ error: 'Nao autenticado' })
  }
  // Backfill householdId for sessions created before multi-tenancy
  if (!req.session.householdId) {
    try {
      const db = getDb()
      const user = db.prepare('SELECT household_id FROM users WHERE id = ?').get(req.session.userId) as { household_id: number } | undefined
      if (user?.household_id) {
        req.session.householdId = user.household_id
      } else {
        req.session.householdId = 1
      }
    } catch {
      req.session.householdId = 1
    }
  }
  next()
}

export function requireSuperAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.session.isSuperAdmin) {
    return res.status(403).json({ error: 'Acesso restrito a administradores' })
  }
  next()
}

export function demoReadOnly(req: Request, res: Response, next: NextFunction) {
  if (req.session.isDemo && req.method !== 'GET') {
    return res.status(403).json({ error: 'Modo demonstração: não é possível guardar dados' })
  }
  next()
}
