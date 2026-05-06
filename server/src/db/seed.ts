import { getDb, initializeDb } from './connection'
import bcrypt from 'bcryptjs'
import {
  format,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  getDay,
  subMonths,
  isAfter,
  isBefore,
} from 'date-fns'

async function seed() {
  console.log('A iniciar seed da base de dados...')

  // Inicializar schema
  initializeDb()
  const db = getDb()

  // Limpar dados existentes
  console.log('A limpar dados existentes...')
  db.exec('DELETE FROM documents')
  db.exec('DELETE FROM insurance_policies')
  db.exec('DELETE FROM monthly_payments')
  db.exec('DELETE FROM work_sessions')
  db.exec('DELETE FROM schedule_exceptions')
  db.exec('DELETE FROM schedule_defaults')
  db.exec('DELETE FROM worker_profile')
  db.exec('DELETE FROM rate_history')
  db.exec('DELETE FROM settings')
  db.exec('DELETE FROM users')

  // 1. Criar utilizadores
  console.log('A criar utilizadores...')
  const nunoHash = bcrypt.hashSync('1234', 10)
  const inesHash = bcrypt.hashSync('5678', 10)

  db.prepare('INSERT INTO users (name, pin_hash, role) VALUES (?, ?, ?)').run(
    'Nuno',
    nunoHash,
    'admin'
  )
  db.prepare('INSERT INTO users (name, pin_hash, role) VALUES (?, ?, ?)').run(
    'Ines',
    inesHash,
    'member'
  )
  console.log('  - Nuno (admin, PIN: 1234)')
  console.log('  - Ines (member, PIN: 5678)')

  // 2. Definicoes
  console.log('A criar definicoes...')
  db.prepare('INSERT INTO settings (key, value) VALUES (?, ?)').run(
    'contracted_hours_week',
    '6'
  )
  console.log('  - contracted_hours_week: 6')

  // 3. Historico de tarifas
  console.log('A criar historico de tarifas...')
  db.prepare(
    'INSERT INTO rate_history (rate, effective_from, created_by_user_id) VALUES (?, ?, ?)'
  ).run(10.0, '2024-01-01', 1)
  console.log('  - 10.00 EUR/hora desde 2024-01-01')

  // 4. Perfil da trabalhadora
  console.log('A criar perfil da trabalhadora...')
  db.prepare(
    `INSERT INTO worker_profile (full_name, phone, email, nif, address, emergency_contact_name, emergency_contact_phone, start_date)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    'Maria Silva',
    '+351 912 345 678',
    null,
    '123456789',
    'Rua das Flores 42, 1200-195 Lisboa',
    'Ricardo Silva',
    '+351 912 345 679',
    '2024-01-08'
  )
  console.log('  - Maria Silva')

  // 5. Horario padrao
  console.log('A criar horario padrao...')
  db.prepare(
    'INSERT INTO schedule_defaults (weekday, default_hours, start_time, end_time) VALUES (?, ?, ?, ?)'
  ).run(1, 3, '09:00', '12:00') // Segunda-feira
  db.prepare(
    'INSERT INTO schedule_defaults (weekday, default_hours, start_time, end_time) VALUES (?, ?, ?, ?)'
  ).run(5, 3, '09:00', '12:00') // Sexta-feira
  console.log('  - Segunda-feira: 09:00-12:00 (3h)')
  console.log('  - Sexta-feira: 09:00-12:00 (3h)')

  // 6. Sessoes de trabalho dos ultimos 3 meses
  console.log('A criar sessoes de trabalho...')
  const now = new Date()
  const insertSession = db.prepare(
    `INSERT INTO work_sessions (date, start_time, end_time, duration_minutes, logged_by_user_id, notes)
     VALUES (?, ?, ?, ?, ?, ?)`
  )

  let totalSessions = 0

  for (let i = 0; i < 3; i++) {
    const monthDate = subMonths(now, i)
    const monthStart = startOfMonth(monthDate)
    const monthEnd = endOfMonth(monthDate)

    // Limitar ao dia de hoje se for o mes corrente
    const effectiveEnd = i === 0 ? now : monthEnd

    const days = eachDayOfInterval({ start: monthStart, end: effectiveEnd })

    for (const day of days) {
      const dayOfWeek = getDay(day) // 0=Dom, 1=Seg, ..., 5=Sex, 6=Sab
      // Inserir sessoes para segundas e sextas
      if (dayOfWeek === 1 || dayOfWeek === 5) {
        // Nao inserir sessoes futuras
        if (isAfter(day, now)) continue

        const dateStr = format(day, 'yyyy-MM-dd')
        insertSession.run(dateStr, '09:00', '12:00', 180, 1, null)
        totalSessions++
      }
    }
  }
  console.log(`  - ${totalSessions} sessoes criadas`)

  // 7. Pagamentos mensais (2 meses completos anteriores)
  console.log('A criar pagamentos mensais...')
  const insertPayment = db.prepare(
    `INSERT INTO monthly_payments (year, month, total_hours_minutes, total_amount, due_date, status, paid_date, paid_by_user_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  )

  for (let i = 1; i <= 2; i++) {
    const paymentMonth = subMonths(now, i)
    const year = paymentMonth.getFullYear()
    const month = paymentMonth.getMonth() + 1 // 1-indexed

    // Contar sessoes deste mes
    const monthStartStr = format(startOfMonth(paymentMonth), 'yyyy-MM-dd')
    const monthEndStr = format(endOfMonth(paymentMonth), 'yyyy-MM-dd')

    const sessionsInMonth = db
      .prepare(
        'SELECT COUNT(*) as count, SUM(duration_minutes) as total FROM work_sessions WHERE date >= ? AND date <= ?'
      )
      .get(monthStartStr, monthEndStr) as { count: number; total: number }

    const totalMinutes = sessionsInMonth.total || 0
    const totalAmount = (totalMinutes / 60) * 10.0 // 10 EUR/hora

    // Ultimo dia util do mes como due_date (simplificado)
    const lastDay = endOfMonth(paymentMonth)
    const dueDateStr = format(lastDay, 'yyyy-MM-dd')
    const paidDateStr = format(lastDay, 'yyyy-MM-dd')

    insertPayment.run(
      year,
      month,
      totalMinutes,
      totalAmount,
      dueDateStr,
      'paid',
      paidDateStr,
      1
    )
    console.log(
      `  - ${year}-${String(month).padStart(2, '0')}: ${totalMinutes} min, ${totalAmount.toFixed(2)} EUR (pago)`
    )
  }

  // 8. Seguro
  console.log('A criar apolice de seguro...')
  db.prepare(
    `INSERT INTO insurance_policies (company, policy_number, coverage_start, coverage_end, premium, payment_frequency, renewal_date, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    'Fidelidade',
    'APT-2024-001',
    '2024-01-01',
    '2024-12-31',
    120.0,
    'annual',
    '2024-12-01',
    'Acidentes de Trabalho'
  )
  console.log('  - Fidelidade: APT-2024-001 (Acidentes de Trabalho)')

  console.log('')
  console.log('Seed concluido com sucesso!')
}

// Executar como script standalone
const isMainModule =
  require.main === module ||
  (typeof __filename !== 'undefined' && process.argv[1] === __filename)

if (isMainModule) {
  seed()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Erro no seed:', err)
      process.exit(1)
    })
}

export default seed
