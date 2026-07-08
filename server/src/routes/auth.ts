import { Router, Request, Response } from 'express'
import bcrypt from 'bcryptjs'
import { getDb } from '../db/connection'
import { User } from '../types'

const router = Router()

// GET /api/auth/users - lista de utilizadores da casa (para o seletor de login)
router.get('/users', (_req: Request, res: Response) => {
  const db = getDb()
  const users = db.prepare('SELECT id, name FROM users ORDER BY id').all() as Array<{
    id: number
    name: string
  }>
  return res.json(users)
})

// POST /api/auth/login
router.post('/login', (req: Request, res: Response) => {
  const { userId, pin } = req.body as { userId: number; pin: string }

  if (!userId || !pin) {
    return res.status(400).json({ error: 'Utilizador e PIN sao obrigatorios' })
  }

  const db = getDb()
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as User | undefined
  if (!user) {
    return res.status(401).json({ error: 'Utilizador nao encontrado' })
  }

  if (!bcrypt.compareSync(pin, user.pin_hash)) {
    return res.status(401).json({ error: 'PIN incorreto' })
  }

  req.session.userId = user.id
  req.session.userName = user.name

  return res.json({
    user: {
      id: user.id,
      name: user.name,
      needs_pin_change: !!user.needs_pin_change,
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

// GET /api/auth/me
router.get('/me', (req: Request, res: Response) => {
  if (!req.session.userId) {
    return res.status(401).json({ error: 'Nao autenticado' })
  }

  const db = getDb()
  const user = db
    .prepare('SELECT id, name, needs_pin_change FROM users WHERE id = ?')
    .get(req.session.userId) as { id: number; name: string; needs_pin_change: number } | undefined

  if (!user) {
    return res.status(401).json({ error: 'Utilizador nao encontrado' })
  }

  return res.json({
    user: {
      id: user.id,
      name: user.name,
      needs_pin_change: !!user.needs_pin_change,
    },
  })
})

// PUT /api/auth/pin - alterar o próprio PIN
router.put('/pin', (req: Request, res: Response) => {
  if (!req.session.userId) {
    return res.status(401).json({ error: 'Nao autenticado' })
  }

  const { newPin } = req.body as { newPin: string }

  if (!newPin || !/^\d{4}$/.test(newPin)) {
    return res.status(400).json({ error: 'O PIN deve ter exatamente 4 dígitos' })
  }

  // Não pode ter todos os dígitos iguais (0000, 1111, ...)
  if (new Set(newPin).size === 1) {
    return res.status(400).json({ error: 'O PIN não pode ter todos os dígitos iguais' })
  }

  // Não pode ser sequencial (1234, 4321, ...)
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
