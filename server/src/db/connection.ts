import Database from 'better-sqlite3'
import path from 'path'
import fs from 'fs'
import bcrypt from 'bcryptjs'

let db: Database.Database | null = null

// Definições por omissão criadas na primeira inicialização.
const DEFAULT_SETTINGS: Record<string, string> = {
  hourly_rate: '7.5', // € por hora-pessoa
  calc_mode: 'hour_person', // único modo por agora; preparado para futuros
  round_minutes: '5', // arredondamento da duração
}

export function getDb(): Database.Database {
  if (!db) {
    const dbPath = process.env.DB_PATH || path.resolve(__dirname, '../../data/casa.db')
    const dataDir = path.dirname(dbPath)
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true })
    }
    db = new Database(dbPath)
    db.pragma('journal_mode = WAL')
    db.pragma('foreign_keys = ON')
  }
  return db
}

export function initializeDb(): void {
  const database = getDb()

  const schemaPath = path.resolve(__dirname, 'schema.sql')
  if (!fs.existsSync(schemaPath)) {
    console.error('Ficheiro schema.sql nao encontrado em:', schemaPath)
    process.exit(1)
  }
  database.exec(fs.readFileSync(schemaPath, 'utf-8'))

  seedDefaultSettings(database)
  seedUsers(database)

  console.log('Base de dados inicializada')
}

function seedDefaultSettings(database: Database.Database): void {
  const insert = database.prepare(
    'INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)'
  )
  for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
    insert.run(key, value)
  }
}

// Cria os dois utilizadores da casa na primeira execução.
// PIN inicial 0000 (needs_pin_change = 1 obriga a definir um novo no 1º acesso).
function seedUsers(database: Database.Database): void {
  const count = (database.prepare('SELECT COUNT(*) AS n FROM users').get() as { n: number }).n
  if (count > 0) return

  const names = (process.env.CASA_USERS || 'Nuno,Mulher')
    .split(',')
    .map((n) => n.trim())
    .filter(Boolean)

  const initialPin = bcrypt.hashSync('0000', 10)
  const insert = database.prepare(
    'INSERT INTO users (name, pin_hash, needs_pin_change) VALUES (?, ?, 1)'
  )
  for (const name of names) {
    insert.run(name, initialPin)
  }
  console.log(`Utilizadores criados: ${names.join(', ')} (PIN inicial 0000)`)
}

export function closeDb(): void {
  if (db) {
    db.close()
    db = null
  }
}
