import { Router, Request, Response } from 'express'
import bcrypt from 'bcryptjs'
import { getDb } from '../db/connection'
import { User, Household } from '../types'

const router = Router()

// POST /api/auth/register
router.post('/register', (req: Request, res: Response) => {
  const { name, email, password } = req.body as { name: string; email: string; password: string }

  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Nome, email e password sao obrigatorios' })
  }

  if (password.length < 8) {
    return res.status(400).json({ error: 'A password deve ter pelo menos 8 caracteres' })
  }

  const db = getDb()

  // Check if email already exists
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email) as { id: number } | undefined
  if (existing) {
    return res.status(409).json({ error: 'Este email ja esta registado' })
  }

  const passwordHash = bcrypt.hashSync(password, 10)
  const householdName = `Casa de ${name}`

  const householdResult = db.prepare(
    "INSERT INTO households (name) VALUES (?)"
  ).run(householdName)
  const householdId = householdResult.lastInsertRowid as number

  const userResult = db.prepare(
    "INSERT INTO users (household_id, name, email, password_hash, pin_hash, role, needs_pin_change) VALUES (?, ?, ?, ?, '', 'admin', 1)"
  ).run(householdId, name, email, passwordHash)
  const userId = userResult.lastInsertRowid as number

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as User

  req.session.userId = user.id
  req.session.userName = user.name
  req.session.householdId = householdId
  req.session.isDemo = false
  req.session.isSuperAdmin = !!user.is_super_admin

  return res.status(201).json({
    user: {
      id: user.id,
      name: user.name,
      role: user.role,
      needs_pin_change: !!user.needs_pin_change,
      isDemo: false,
      isSuperAdmin: !!user.is_super_admin,
    },
  })
})

// POST /api/auth/lookup
router.post('/lookup', (req: Request, res: Response) => {
  const { email } = req.body as { email: string }

  if (!email) {
    return res.status(400).json({ error: 'Email obrigatorio' })
  }

  const db = getDb()
  const user = db.prepare('SELECT id, name FROM users WHERE email = ?').get(email) as
    | { id: number; name: string }
    | undefined

  if (!user) {
    return res.status(404).json({ error: 'Email nao encontrado' })
  }

  return res.json({ userId: user.id, name: user.name })
})

// POST /api/auth/login
router.post('/login', (req: Request, res: Response) => {
  const { userId, pin } = req.body as { userId: number; pin: string }

  if (!userId || !pin) {
    return res.status(400).json({ error: 'ID do utilizador e PIN sao obrigatorios' })
  }

  const db = getDb()
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as User | undefined

  if (!user) {
    return res.status(401).json({ error: 'Utilizador nao encontrado' })
  }

  const validPin = bcrypt.compareSync(pin, user.pin_hash)
  if (!validPin) {
    return res.status(401).json({ error: 'PIN incorreto' })
  }

  req.session.userId = user.id
  req.session.userName = user.name
  req.session.householdId = user.household_id
  req.session.isDemo = false
  req.session.isSuperAdmin = !!user.is_super_admin

  return res.json({
    user: {
      id: user.id,
      name: user.name,
      role: user.role,
      needs_pin_change: !!user.needs_pin_change,
      isDemo: false,
      isSuperAdmin: !!user.is_super_admin,
    },
  })
})

// POST /api/auth/demo
router.post('/demo', (req: Request, res: Response) => {
  const db = getDb()

  const demoHousehold = db.prepare('SELECT * FROM households WHERE is_demo = 1').get() as Household | undefined
  if (!demoHousehold) {
    return res.status(500).json({ error: 'Household de demonstração nao encontrado' })
  }

  const demoUser = db.prepare('SELECT * FROM users WHERE household_id = ? LIMIT 1').get(demoHousehold.id) as User | undefined
  if (!demoUser) {
    return res.status(500).json({ error: 'Utilizador de demonstração nao encontrado' })
  }

  req.session.userId = demoUser.id
  req.session.userName = demoUser.name
  req.session.householdId = demoHousehold.id
  req.session.isDemo = true
  req.session.isSuperAdmin = false

  return res.json({
    user: {
      id: demoUser.id,
      name: demoUser.name,
      role: demoUser.role,
      needs_pin_change: false,
      isDemo: true,
      isSuperAdmin: false,
    },
  })
})

// POST /api/auth/logout
router.post('/logout', (req: Request, res: Response) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ error: 'Erro ao terminar sessao' })
    }
    res.clearCookie('connect.sid')
    return res.json({ message: 'Sessao terminada' })
  })
})

// Helper: backfill householdId for legacy sessions
function ensureHouseholdId(req: Request): void {
  if (!req.session.householdId && req.session.userId) {
    try {
      const db = getDb()
      const u = db.prepare('SELECT household_id FROM users WHERE id = ?').get(req.session.userId) as { household_id: number } | undefined
      req.session.householdId = u?.household_id || 1
    } catch {
      req.session.householdId = 1
    }
  }
}

// GET /api/auth/me
router.get('/me', (req: Request, res: Response) => {
  if (!req.session.userId) {
    return res.status(401).json({ error: 'Nao autenticado' })
  }
  ensureHouseholdId(req)

  const db = getDb()
  const user = db
    .prepare('SELECT id, name, role, needs_pin_change, is_super_admin FROM users WHERE id = ?')
    .get(req.session.userId) as { id: number; name: string; role: string; needs_pin_change: number; is_super_admin: number } | undefined

  if (!user) {
    return res.status(401).json({ error: 'Utilizador nao encontrado' })
  }

  return res.json({
    user: {
      id: user.id,
      name: user.name,
      role: user.role,
      needs_pin_change: !!user.needs_pin_change,
      isDemo: !!req.session.isDemo,
      isSuperAdmin: !!user.is_super_admin,
    },
  })
})

// GET /api/auth/users - list users in current household
router.get('/users', (req: Request, res: Response) => {
  if (!req.session.userId) {
    return res.status(401).json({ error: 'Nao autenticado' })
  }
  ensureHouseholdId(req)

  const db = getDb()
  const users = db
    .prepare('SELECT id, name, role, created_at FROM users WHERE household_id = ? ORDER BY id')
    .all(req.session.householdId) as Array<{ id: number; name: string; role: string; created_at: string }>

  return res.json(users)
})

// PUT /api/auth/pin - alterar PIN
router.put('/pin', (req: Request, res: Response) => {
  if (!req.session.userId) {
    return res.status(401).json({ error: 'Nao autenticado' })
  }
  ensureHouseholdId(req)

  const { newPin } = req.body as { newPin: string }

  if (!newPin || !/^\d{4}$/.test(newPin)) {
    return res.status(400).json({ error: 'O PIN deve ter exatamente 4 dígitos' })
  }

  // Validar: não pode ter todos os dígitos iguais (0000, 1111, etc.)
  if (new Set(newPin).size === 1) {
    return res.status(400).json({ error: 'O PIN não pode ter todos os dígitos iguais' })
  }

  // Validar: não pode ser sequencial (1234, 4321, 2345, etc.)
  const digits = newPin.split('').map(Number)
  const diffs = [digits[1] - digits[0], digits[2] - digits[1], digits[3] - digits[2]]
  if (
    (diffs[0] === 1 && diffs[1] === 1 && diffs[2] === 1) ||
    (diffs[0] === -1 && diffs[1] === -1 && diffs[2] === -1)
  ) {
    return res.status(400).json({ error: 'O PIN não pode ser uma sequência' })
  }

  const hash = bcrypt.hashSync(newPin, 10)
  const db = getDb()

  db.prepare('UPDATE users SET pin_hash = ?, needs_pin_change = 0 WHERE id = ?').run(
    hash,
    req.session.userId
  )

  return res.json({ success: true })
})

export default router
