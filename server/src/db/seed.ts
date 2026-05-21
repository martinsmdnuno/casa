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
} from 'date-fns'

// Nome propositadamente distinto do padrão de registo ("Casa de {nome}")
// para o seed nunca apagar o household de um utilizador real.
const SEED_HOUSEHOLD_NAME = 'Casa Seed (dev)'
// Emails .local de dev — usados para identificar e limpar seeds anteriores.
const SEED_EMAILS = ['nuno@casa.local', 'ines@casa.local']

async function seed() {
  console.log('A iniciar seed da base de dados...')

  // Inicializar schema + migrações (cria também o household de demonstração)
  initializeDb()
  const db = getDb()

  // Recriar o household de seed do zero. Limpamos qualquer seed anterior
  // identificando-o pelos emails .local (os emails são únicos a nível global,
  // por isso é preciso removê-los antes de reinserir) e também pelo nome.
  // O DELETE em households faz cascade para todos os dados associados, sem
  // tocar no household de demonstração nem nos de utilizadores reais.
  console.log('A recriar household de seed...')
  const placeholders = SEED_EMAILS.map(() => '?').join(', ')
  const oldHouseholds = db
    .prepare(
      `SELECT DISTINCT household_id AS id FROM users WHERE email IN (${placeholders}) AND household_id IS NOT NULL`
    )
    .all(...SEED_EMAILS) as Array<{ id: number }>
  const deleteHousehold = db.prepare('DELETE FROM households WHERE id = ?')
  for (const h of oldHouseholds) {
    deleteHousehold.run(h.id)
  }
  db.prepare('DELETE FROM households WHERE name = ? AND is_demo = 0').run(SEED_HOUSEHOLD_NAME)
  // Rede de segurança: remover utilizadores órfãos com os emails de seed.
  db.prepare(`DELETE FROM users WHERE email IN (${placeholders})`).run(...SEED_EMAILS)
  const householdId = db
    .prepare('INSERT INTO households (name, is_demo) VALUES (?, 0)')
    .run(SEED_HOUSEHOLD_NAME).lastInsertRowid as number

  // 1. Utilizadores — com email (para o login por email) e PIN
  console.log('A criar utilizadores...')
  const nunoHash = bcrypt.hashSync('1234', 10)
  const inesHash = bcrypt.hashSync('5678', 10)

  const nunoId = db
    .prepare(
      "INSERT INTO users (household_id, name, email, pin_hash, needs_pin_change, role) VALUES (?, 'Nuno', 'nuno@casa.local', ?, 0, 'admin')"
    )
    .run(householdId, nunoHash).lastInsertRowid as number
  db.prepare(
    "INSERT INTO users (household_id, name, email, pin_hash, needs_pin_change, role) VALUES (?, 'Ines', 'ines@casa.local', ?, 0, 'member')"
  ).run(householdId, inesHash)
  console.log('  - Nuno (admin, email: nuno@casa.local, PIN: 1234)')
  console.log('  - Ines (member, email: ines@casa.local, PIN: 5678)')

  // 2. Definicoes
  console.log('A criar definicoes...')
  db.prepare('INSERT INTO settings (household_id, key, value) VALUES (?, ?, ?)').run(
    householdId,
    'contracted_hours_week',
    '6'
  )

  // 3. Historico de tarifas
  console.log('A criar historico de tarifas...')
  db.prepare(
    'INSERT INTO rate_history (household_id, rate, effective_from, created_by_user_id) VALUES (?, ?, ?, ?)'
  ).run(householdId, 10.0, '2024-01-01', nunoId)

  // 4. Perfil da trabalhadora
  console.log('A criar perfil da trabalhadora...')
  db.prepare(
    `INSERT INTO worker_profile (household_id, full_name, phone, email, nif, address, emergency_contact_name, emergency_contact_phone, start_date)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    householdId,
    'Maria Silva',
    '+351 912 345 678',
    null,
    '123456789',
    'Rua das Flores 42, 1200-195 Lisboa',
    'Ricardo Silva',
    '+351 912 345 679',
    '2024-01-08'
  )

  // 5. Horario padrao — Segunda e Sexta, 09:00-12:00 (3h)
  console.log('A criar horario padrao...')
  const insertScheduleDefault = db.prepare(
    'INSERT INTO schedule_defaults (household_id, weekday, default_hours, start_time, end_time) VALUES (?, ?, ?, ?, ?)'
  )
  insertScheduleDefault.run(householdId, 1, 3, '09:00', '12:00') // Segunda-feira
  insertScheduleDefault.run(householdId, 5, 3, '09:00', '12:00') // Sexta-feira

  // 6. Sessoes de trabalho dos ultimos 3 meses (segundas e sextas)
  console.log('A criar sessoes de trabalho...')
  const now = new Date()
  const insertSession = db.prepare(
    `INSERT INTO work_sessions (household_id, date, start_time, end_time, duration_minutes, logged_by_user_id, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  )

  let totalSessions = 0

  for (let i = 0; i < 3; i++) {
    const monthDate = subMonths(now, i)
    const monthStart = startOfMonth(monthDate)
    const monthEnd = endOfMonth(monthDate)
    const effectiveEnd = i === 0 ? now : monthEnd

    const days = eachDayOfInterval({ start: monthStart, end: effectiveEnd })

    for (const day of days) {
      const dayOfWeek = getDay(day) // 0=Dom, 1=Seg, ..., 5=Sex, 6=Sab
      if (dayOfWeek === 1 || dayOfWeek === 5) {
        if (isAfter(day, now)) continue // nao inserir sessoes futuras
        insertSession.run(householdId, format(day, 'yyyy-MM-dd'), '09:00', '12:00', 180, nunoId, null)
        totalSessions++
      }
    }
  }
  console.log(`  - ${totalSessions} sessoes criadas`)

  // 7. Pagamentos mensais (2 meses completos anteriores, marcados como pagos)
  console.log('A criar pagamentos mensais...')
  const insertPayment = db.prepare(
    `INSERT INTO monthly_payments (household_id, year, month, total_hours_minutes, total_amount, due_date, status, paid_date, paid_by_user_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )

  for (let i = 1; i <= 2; i++) {
    const paymentMonth = subMonths(now, i)
    const year = paymentMonth.getFullYear()
    const month = paymentMonth.getMonth() + 1
    const monthStartStr = format(startOfMonth(paymentMonth), 'yyyy-MM-dd')
    const monthEndStr = format(endOfMonth(paymentMonth), 'yyyy-MM-dd')

    const sessionsInMonth = db
      .prepare(
        'SELECT COUNT(*) as count, SUM(duration_minutes) as total FROM work_sessions WHERE household_id = ? AND date >= ? AND date <= ?'
      )
      .get(householdId, monthStartStr, monthEndStr) as { count: number; total: number }

    const totalMinutes = sessionsInMonth.total || 0
    const totalAmount = (totalMinutes / 60) * 10.0
    const dueDateStr = format(endOfMonth(paymentMonth), 'yyyy-MM-dd')

    insertPayment.run(householdId, year, month, totalMinutes, totalAmount, dueDateStr, 'paid', dueDateStr, nunoId)
    console.log(
      `  - ${year}-${String(month).padStart(2, '0')}: ${totalMinutes} min, ${totalAmount.toFixed(2)} EUR (pago)`
    )
  }

  // 8. Seguro
  console.log('A criar apolice de seguro...')
  db.prepare(
    `INSERT INTO insurance_policies (household_id, company, policy_number, coverage_start, coverage_end, premium, payment_frequency, renewal_date, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    householdId,
    'Fidelidade',
    'APT-2024-001',
    '2024-01-01',
    '2024-12-31',
    120.0,
    'annual',
    '2024-12-01',
    'Acidentes de Trabalho'
  )

  console.log('')
  console.log(`Seed concluido com sucesso! (household #${householdId} "${SEED_HOUSEHOLD_NAME}")`)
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
