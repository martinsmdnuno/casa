import { getDb, initializeDb } from './connection'
import bcrypt from 'bcryptjs'

function resetProduction() {
  console.log('=== RESET PRODUÇÃO ===')
  console.log('')

  // Inicializar schema (inclui migrações e seed demo)
  initializeDb()
  const db = getDb()

  // Limpar dados do household principal (id=1) e re-criar
  console.log('A limpar dados do household principal...')
  db.exec('DELETE FROM documents WHERE household_id = 1')
  db.exec('DELETE FROM insurance_policies WHERE household_id = 1')
  db.exec('DELETE FROM monthly_payments WHERE household_id = 1')
  db.exec('DELETE FROM work_sessions WHERE household_id = 1')
  db.exec('DELETE FROM schedule_exceptions WHERE household_id = 1')
  db.exec('DELETE FROM schedule_defaults WHERE household_id = 1')
  db.exec('DELETE FROM worker_profile WHERE household_id = 1')
  db.exec('DELETE FROM rate_history WHERE household_id = 1')
  db.exec('DELETE FROM settings WHERE household_id = 1')
  db.exec('DELETE FROM users WHERE household_id = 1')

  // Garantir que household 1 existe com o nome correto
  const existing = db.prepare('SELECT id FROM households WHERE id = 1').get()
  if (existing) {
    db.prepare("UPDATE households SET name = 'Casa do Nuno' WHERE id = 1").run()
  } else {
    db.prepare("INSERT INTO households (id, name) VALUES (1, 'Casa do Nuno')").run()
  }

  // 1. Criar utilizadores com PIN temporário "0000" e needs_pin_change=1
  console.log('A criar utilizadores...')
  const tempPinHash = bcrypt.hashSync('0000', 10)
  const passwordHash = bcrypt.hashSync('casa2025', 10)

  const today = new Date()
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`

  db.prepare(
    'INSERT INTO users (household_id, name, email, password_hash, pin_hash, role, needs_pin_change, is_super_admin) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  ).run(1, 'Nuno', 'nuno@casa.app', passwordHash, tempPinHash, 'admin', 1, 1)

  db.prepare(
    'INSERT INTO users (household_id, name, email, password_hash, pin_hash, role, needs_pin_change, is_super_admin) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  ).run(1, 'Inês', 'ines@casa.app', passwordHash, tempPinHash, 'member', 1, 0)

  console.log('  ✓ Nuno (admin, super_admin) — PIN temporário: 0000')
  console.log('  ✓ Inês (member) — PIN temporário: 0000')

  // 2. Tarifa
  console.log('A criar tarifa...')
  db.prepare(
    'INSERT INTO rate_history (household_id, rate, effective_from, created_by_user_id) VALUES (?, ?, ?, ?)'
  ).run(1, 10.0, todayStr, 1)
  console.log(`  ✓ 10,00 €/hora desde ${todayStr}`)

  // 3. Horário padrão (Seg + Sex, 09:00-12:00)
  console.log('A criar horário padrão...')
  db.prepare(
    'INSERT INTO schedule_defaults (household_id, weekday, default_hours, start_time, end_time) VALUES (?, ?, ?, ?, ?)'
  ).run(1, 1, 3, '09:00', '12:00')
  db.prepare(
    'INSERT INTO schedule_defaults (household_id, weekday, default_hours, start_time, end_time) VALUES (?, ?, ?, ?, ?)'
  ).run(1, 5, 3, '09:00', '12:00')
  console.log('  ✓ Segunda-feira: 09:00-12:00 (3h)')
  console.log('  ✓ Sexta-feira: 09:00-12:00 (3h)')

  // 4. Sessões de Março 2026
  console.log('A criar sessões de Março 2026...')
  db.prepare(
    'INSERT INTO work_sessions (household_id, date, start_time, end_time, duration_minutes, logged_by_user_id) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(1, '2026-03-20', '09:00', '11:00', 120, 1)
  db.prepare(
    'INSERT INTO work_sessions (household_id, date, start_time, end_time, duration_minutes, logged_by_user_id) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(1, '2026-03-27', '09:00', '11:00', 120, 1)
  console.log('  ✓ 2026-03-20: 09:00-11:00 (120min)')
  console.log('  ✓ 2026-03-27: 09:00-11:00 (120min)')

  console.log('')
  console.log('=== RESET CONCLUÍDO ===')
  console.log('')
  console.log('Ambos os utilizadores devem alterar o PIN no primeiro login.')
  console.log('PIN temporário: 0000')
  console.log('Password: casa2025')
}

// Executar
resetProduction()
process.exit(0)
