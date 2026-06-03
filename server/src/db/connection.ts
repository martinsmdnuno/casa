import Database from 'better-sqlite3'
import path from 'path'
import fs from 'fs'
import bcrypt from 'bcryptjs'

let db: Database.Database | null = null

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
  const schema = fs.readFileSync(schemaPath, 'utf-8')
  database.exec(schema)

  // Run all migrations (try/catch to skip if already applied)
  const migrations = [
    'ALTER TABLE users ADD COLUMN household_id INTEGER',
    'ALTER TABLE users ADD COLUMN email TEXT',
    'ALTER TABLE users ADD COLUMN password_hash TEXT',
    'ALTER TABLE users ADD COLUMN is_super_admin INTEGER NOT NULL DEFAULT 0',
    'ALTER TABLE users ADD COLUMN needs_pin_change INTEGER NOT NULL DEFAULT 1',
    'ALTER TABLE rate_history ADD COLUMN household_id INTEGER',
    'ALTER TABLE worker_profile ADD COLUMN household_id INTEGER',
    'ALTER TABLE schedule_defaults ADD COLUMN household_id INTEGER',
    'ALTER TABLE schedule_exceptions ADD COLUMN household_id INTEGER',
    'ALTER TABLE work_sessions ADD COLUMN household_id INTEGER',
    'ALTER TABLE work_sessions ADD COLUMN worker_count INTEGER NOT NULL DEFAULT 2',
    'ALTER TABLE monthly_payments ADD COLUMN household_id INTEGER',
    'ALTER TABLE insurance_policies ADD COLUMN household_id INTEGER',
    'ALTER TABLE documents ADD COLUMN household_id INTEGER',
    'ALTER TABLE settings ADD COLUMN household_id INTEGER REFERENCES households(id)',
  ]

  for (const migration of migrations) {
    try {
      database.exec(migration)
    } catch {
      // Already applied
    }
  }

  // Ensure default household exists
  const existingHousehold = database.prepare('SELECT id FROM households WHERE id = 1').get()
  if (!existingHousehold) {
    database.prepare("INSERT INTO households (id, name) VALUES (1, 'Principal')").run()
    console.log('Household principal criado')
  }

  // Assign all orphaned data to household 1
  const tables = ['users', 'rate_history', 'worker_profile', 'schedule_defaults',
    'schedule_exceptions', 'work_sessions', 'monthly_payments', 'insurance_policies', 'documents', 'settings']
  for (const table of tables) {
    try {
      database.exec(`UPDATE ${table} SET household_id = 1 WHERE household_id IS NULL`)
    } catch {
      // Table might not have the column yet
    }
  }

  // Migrate monthly_payments UNIQUE constraint from (year,month) to (household_id,year,month)
  try {
    const tableInfo = database.prepare(
      "SELECT sql FROM sqlite_master WHERE type='table' AND name='monthly_payments'"
    ).get() as { sql: string } | undefined

    if (tableInfo && !tableInfo.sql.includes('household_id, year, month')) {
      database.exec(`
        CREATE TABLE IF NOT EXISTS monthly_payments_new (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          household_id INTEGER NOT NULL DEFAULT 1 REFERENCES households(id) ON DELETE CASCADE,
          year INTEGER NOT NULL,
          month INTEGER NOT NULL,
          total_hours_minutes INTEGER NOT NULL DEFAULT 0,
          total_amount REAL NOT NULL DEFAULT 0,
          due_date DATE,
          status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid')),
          paid_date DATE,
          paid_by_user_id INTEGER REFERENCES users(id),
          notes TEXT,
          created_at TEXT NOT NULL DEFAULT (datetime('now')),
          updated_at TEXT NOT NULL DEFAULT (datetime('now')),
          UNIQUE(household_id, year, month)
        );
        INSERT OR IGNORE INTO monthly_payments_new
          SELECT id, COALESCE(household_id, 1), year, month, total_hours_minutes,
                 total_amount, due_date, status, paid_date, paid_by_user_id,
                 notes, created_at, updated_at
          FROM monthly_payments;
        DROP TABLE monthly_payments;
        ALTER TABLE monthly_payments_new RENAME TO monthly_payments;
      `)
      console.log('Migração: monthly_payments constraint atualizado')
    }
  } catch (e) {
    console.error('Erro na migração monthly_payments:', e)
  }

  seedDemoData(database)

  console.log('Base de dados inicializada com sucesso')
}

function seedDemoData(database: Database.Database): void {
  // Always recreate demo data so it stays current
  const existing = database.prepare('SELECT id FROM households WHERE is_demo = 1').get() as { id: number } | undefined
  if (existing) {
    // Clear and reseed if sessions are stale (all before 2026)
    const recentSession = database.prepare(
      "SELECT id FROM work_sessions WHERE household_id = ? AND date >= '2026-01-01' LIMIT 1"
    ).get(existing.id)
    if (recentSession) return // Already has current data
    // Clear stale demo data
    database.prepare('DELETE FROM work_sessions WHERE household_id = ?').run(existing.id)
    database.prepare('DELETE FROM monthly_payments WHERE household_id = ?').run(existing.id)
    database.prepare('DELETE FROM schedule_exceptions WHERE household_id = ?').run(existing.id)
    database.prepare('DELETE FROM insurance_policies WHERE household_id = ?').run(existing.id)
    reseedDemoSessions(database, existing.id)
    console.log('Dados de demonstração atualizados')
    return
  }

  // Create demo household from scratch
  const householdResult = database.prepare(
    "INSERT INTO households (name, is_demo) VALUES ('Demonstração', 1)"
  ).run()
  const hid = householdResult.lastInsertRowid as number

  // Demo user
  const pinHash = bcrypt.hashSync('1357', 10)
  const userResult = database.prepare(
    "INSERT INTO users (household_id, name, email, pin_hash, needs_pin_change, role) VALUES (?, 'Demo', 'demo@casaapp.pt', ?, 0, 'admin')"
  ).run(hid, pinHash)
  const uid = userResult.lastInsertRowid as number

  // Worker — Ana Silva, 3 anos de serviço, perfil completo
  database.prepare(`
    INSERT INTO worker_profile
      (household_id, full_name, phone, email, nif, address,
       emergency_contact_name, emergency_contact_phone, start_date)
    VALUES (?, 'Ana Silva', '+351 916 234 789', 'ana.silva@gmail.com',
            '213 456 789', 'Rua das Flores 12, 2º Dto, 1200-001 Lisboa',
            'Carlos Silva', '+351 962 345 678', '2022-03-07')
  `).run(hid)

  // Rate history — started at 10€, raised to 12€ in Jan 2025
  database.prepare(
    "INSERT INTO rate_history (household_id, rate, effective_from, created_by_user_id) VALUES (?, 10, '2022-03-07', ?)"
  ).run(hid, uid)
  database.prepare(
    "INSERT INTO rate_history (household_id, rate, effective_from, created_by_user_id) VALUES (?, 12, '2025-01-01', ?)"
  ).run(hid, uid)

  // Schedule: Segunda + Sexta, 09:00–13:00 (4h cada)
  database.prepare(
    "INSERT INTO schedule_defaults (household_id, weekday, default_hours, start_time, end_time) VALUES (?, 1, 4, '09:00', '13:00')"
  ).run(hid)
  database.prepare(
    "INSERT INTO schedule_defaults (household_id, weekday, default_hours, start_time, end_time) VALUES (?, 5, 4, '09:00', '13:00')"
  ).run(hid)

  // Insurance policy
  database.prepare(`
    INSERT INTO insurance_policies
      (household_id, company, policy_number, coverage_start, coverage_end, premium, payment_frequency)
    VALUES (?, 'Fidelidade', 'FID-2024-88321', '2024-01-01', '2026-12-31', 180, 'anual')
  `).run(hid)

  reseedDemoSessions(database, hid)
  console.log('Dados de demonstração criados')
}

function reseedDemoSessions(database: Database.Database, hid: number): void {
  const uid = (database.prepare('SELECT id FROM users WHERE household_id = ?').get(hid) as { id: number }).id

  // Sessions: Apr 2025 → Mar 2026 (current), ~3–4/mês, Mon + Fri
  const sessionDates: Array<{ date: string; start: string; end: string; mins: number }> = [
    // Apr 2025 — 3 sessões
    { date: '2025-04-04', start: '09:00', end: '13:00', mins: 240 },
    { date: '2025-04-11', start: '09:00', end: '13:00', mins: 240 },
    { date: '2025-04-25', start: '09:00', end: '13:00', mins: 240 },
    // Mai 2025 — 4 sessões
    { date: '2025-05-05', start: '09:00', end: '13:00', mins: 240 },
    { date: '2025-05-09', start: '09:00', end: '13:30', mins: 270 },
    { date: '2025-05-19', start: '09:00', end: '13:00', mins: 240 },
    { date: '2025-05-26', start: '09:00', end: '13:00', mins: 240 },
    // Jun 2025 — 4 sessões
    { date: '2025-06-02', start: '09:00', end: '13:00', mins: 240 },
    { date: '2025-06-06', start: '09:00', end: '13:00', mins: 240 },
    { date: '2025-06-16', start: '09:00', end: '13:00', mins: 240 },
    { date: '2025-06-23', start: '09:00', end: '13:00', mins: 240 },
    // Jul 2025 — 3 sessões (verão)
    { date: '2025-07-07', start: '09:00', end: '13:00', mins: 240 },
    { date: '2025-07-14', start: '09:00', end: '13:00', mins: 240 },
    { date: '2025-07-25', start: '09:00', end: '13:00', mins: 240 },
    // Ago 2025 — 2 sessões (férias)
    { date: '2025-08-11', start: '09:00', end: '13:00', mins: 240 },
    { date: '2025-08-22', start: '09:00', end: '13:00', mins: 240 },
    // Set 2025 — 4 sessões
    { date: '2025-09-01', start: '09:00', end: '13:00', mins: 240 },
    { date: '2025-09-05', start: '09:00', end: '13:30', mins: 270 },
    { date: '2025-09-15', start: '09:00', end: '13:00', mins: 240 },
    { date: '2025-09-26', start: '09:00', end: '13:00', mins: 240 },
    // Out 2025 — 4 sessões
    { date: '2025-10-06', start: '09:00', end: '13:00', mins: 240 },
    { date: '2025-10-10', start: '09:00', end: '13:00', mins: 240 },
    { date: '2025-10-20', start: '09:00', end: '13:00', mins: 240 },
    { date: '2025-10-31', start: '09:00', end: '13:00', mins: 240 },
    // Nov 2025 — 4 sessões
    { date: '2025-11-03', start: '09:00', end: '13:00', mins: 240 },
    { date: '2025-11-07', start: '09:00', end: '13:00', mins: 240 },
    { date: '2025-11-17', start: '09:00', end: '13:00', mins: 240 },
    { date: '2025-11-28', start: '09:00', end: '13:00', mins: 240 },
    // Dez 2025 — 3 sessões
    { date: '2025-12-01', start: '09:00', end: '13:00', mins: 240 },
    { date: '2025-12-12', start: '09:00', end: '14:00', mins: 300 },
    { date: '2025-12-19', start: '09:00', end: '13:00', mins: 240 },
    // Jan 2026 — 4 sessões
    { date: '2026-01-05', start: '09:00', end: '13:00', mins: 240 },
    { date: '2026-01-09', start: '09:00', end: '13:00', mins: 240 },
    { date: '2026-01-19', start: '09:00', end: '13:00', mins: 240 },
    { date: '2026-01-26', start: '09:00', end: '13:00', mins: 240 },
    // Fev 2026 — 4 sessões
    { date: '2026-02-02', start: '09:00', end: '13:00', mins: 240 },
    { date: '2026-02-06', start: '09:00', end: '13:30', mins: 270 },
    { date: '2026-02-16', start: '09:00', end: '13:00', mins: 240 },
    { date: '2026-02-27', start: '09:00', end: '13:00', mins: 240 },
    // Mar 2026 — 3 sessões (mês corrente, ainda em curso)
    { date: '2026-03-02', start: '09:00', end: '13:00', mins: 240 },
    { date: '2026-03-09', start: '09:00', end: '13:00', mins: 240 },
    { date: '2026-03-20', start: '09:00', end: '13:00', mins: 240 },
  ]

  // Demo retrata uma única trabalhadora (Ana Silva) → worker_count = 1,
  // para os totais já fixados em monthly_payments abaixo continuarem coerentes.
  const insertSession = database.prepare(
    'INSERT INTO work_sessions (household_id, date, start_time, end_time, duration_minutes, worker_count, logged_by_user_id) VALUES (?, ?, ?, ?, ?, 1, ?)'
  )
  for (const s of sessionDates) {
    insertSession.run(hid, s.date, s.start, s.end, s.mins, uid)
  }

  // Schedule exceptions — 2 dias cancelados para realismo
  database.prepare(
    "INSERT INTO schedule_exceptions (household_id, date, type, reason, created_by_user_id) VALUES (?, '2025-08-04', 'cancelled', 'Férias', ?)"
  ).run(hid, uid)
  database.prepare(
    "INSERT INTO schedule_exceptions (household_id, date, type, reason, created_by_user_id) VALUES (?, '2025-08-08', 'cancelled', 'Férias', ?)"
  ).run(hid, uid)

  // Monthly payments — 12€/h
  // Minutos por mês: variável conforme sessões acima
  const payments = [
    { year: 2025, month: 4,  mins: 720,  amt: 144.00, status: 'paid',    paid: '2025-04-30' },
    { year: 2025, month: 5,  mins: 990,  amt: 198.00, status: 'paid',    paid: '2025-05-30' },
    { year: 2025, month: 6,  mins: 960,  amt: 192.00, status: 'paid',    paid: '2025-06-30' },
    { year: 2025, month: 7,  mins: 720,  amt: 144.00, status: 'paid',    paid: '2025-07-31' },
    { year: 2025, month: 8,  mins: 480,  amt: 96.00,  status: 'paid',    paid: '2025-08-29' },
    { year: 2025, month: 9,  mins: 990,  amt: 198.00, status: 'paid',    paid: '2025-09-30' },
    { year: 2025, month: 10, mins: 960,  amt: 192.00, status: 'paid',    paid: '2025-10-31' },
    { year: 2025, month: 11, mins: 960,  amt: 192.00, status: 'paid',    paid: '2025-11-28' },
    { year: 2025, month: 12, mins: 780,  amt: 156.00, status: 'paid',    paid: '2025-12-31' },
    { year: 2026, month: 1,  mins: 960,  amt: 192.00, status: 'paid',    paid: '2026-01-30' },
    { year: 2026, month: 2,  mins: 990,  amt: 198.00, status: 'paid',    paid: '2026-02-27' },
    { year: 2026, month: 3,  mins: 720,  amt: 144.00, status: 'pending', paid: null },
  ]

  const insertPayment = database.prepare(`
    INSERT INTO monthly_payments
      (household_id, year, month, total_hours_minutes, total_amount, due_date, status, paid_date)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `)
  for (const p of payments) {
    const lastDay = new Date(p.year, p.month, 0).getDate()
    const due = `${p.year}-${String(p.month).padStart(2, '0')}-${lastDay}`
    insertPayment.run(hid, p.year, p.month, p.mins, p.amt, due, p.status, p.paid)
  }
}

export function closeDb(): void {
  if (db) {
    db.close()
    db = null
  }
}
