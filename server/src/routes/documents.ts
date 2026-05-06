import { Router, Request, Response } from 'express'
import multer from 'multer'
import path from 'path'
import fs from 'fs'
import { getDb } from '../db/connection'
import { requireAuth, demoReadOnly } from '../middleware/auth'
import { Document } from '../types'

const router = Router()
router.use(requireAuth)
router.use(demoReadOnly)

// Configurar multer para upload de ficheiros
const uploadsDir = path.resolve(__dirname, '../../data/uploads')
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true })
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadsDir)
  },
  filename: (_req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9)
    const ext = path.extname(file.originalname)
    cb(null, `${uniqueSuffix}${ext}`)
  },
})

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB max
  fileFilter: (_req, file, cb) => {
    // Aceitar PDFs, imagens e documentos comuns
    const allowedMimes = [
      'application/pdf',
      'image/jpeg',
      'image/png',
      'image/gif',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    ]

    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true)
    } else {
      cb(new Error('Tipo de ficheiro nao permitido'))
    }
  },
})

// GET /api/documents
router.get('/', (req: Request, res: Response) => {
  const householdId = req.session.householdId
  const db = getDb()
  const documents = db
    .prepare('SELECT * FROM documents WHERE household_id = ? ORDER BY uploaded_at DESC')
    .all(householdId) as Document[]

  return res.json(documents)
})

// POST /api/documents
router.post('/', upload.single('file'), (req: Request, res: Response) => {
  if (!req.file) {
    return res.status(400).json({ error: 'Ficheiro e obrigatorio' })
  }

  const householdId = req.session.householdId
  const { name, category, related_policy_id } = req.body
  const fileName = name || req.file.originalname

  const db = getDb()

  const result = db
    .prepare(
      `INSERT INTO documents (household_id, name, file_path, category, related_policy_id, uploaded_by_user_id)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run(
      householdId,
      fileName,
      req.file.filename,
      category || null,
      related_policy_id || null,
      req.session.userId
    )

  const created = db
    .prepare('SELECT * FROM documents WHERE id = ?')
    .get(result.lastInsertRowid) as Document

  return res.status(201).json(created)
})

// DELETE /api/documents/:id
router.delete('/:id', (req: Request, res: Response) => {
  const { id } = req.params
  const householdId = req.session.householdId
  const db = getDb()

  const existing = db
    .prepare('SELECT * FROM documents WHERE id = ? AND household_id = ?')
    .get(id, householdId) as Document | undefined

  if (!existing) {
    return res.status(404).json({ error: 'Documento nao encontrado' })
  }

  // Eliminar ficheiro fisico
  const filePath = path.join(uploadsDir, existing.file_path)
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath)
  }

  db.prepare('DELETE FROM documents WHERE id = ? AND household_id = ?').run(id, householdId)

  return res.json({ message: 'Documento eliminado', id: Number(id) })
})

export default router
