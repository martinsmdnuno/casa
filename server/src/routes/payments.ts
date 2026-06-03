import { Router, Request, Response } from 'express'
import ExcelJS from 'exceljs'
import { getDb } from '../db/connection'
import { requireAuth, demoReadOnly } from '../middleware/auth'
import {
  calculateMonthlyPayment,
  getOrCreateMonthlyPayment,
} from '../services/payment.service'
import { MonthlyPayment, WorkerProfile } from '../types'

const router = Router()
router.use(requireAuth)
router.use(demoReadOnly)

// GET /api/payments/current
router.get('/current', (req: Request, res: Response) => {
  const householdId = req.session.householdId
  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth() + 1

  const payment = getOrCreateMonthlyPayment(year, month, householdId!)
  const calculation = calculateMonthlyPayment(year, month, householdId!)

  return res.json({
    payment,
    breakdown: {
      totalMinutes: calculation.totalMinutes,
      totalHours: Math.round((calculation.totalMinutes / 60) * 100) / 100,
      totalAmount: calculation.totalAmount,
      sessionsCount: calculation.sessions.length,
    },
  })
})

// GET /api/payments/history
router.get('/history', (req: Request, res: Response) => {
  const householdId = req.session.householdId
  const db = getDb()
  const payments = db
    .prepare('SELECT * FROM monthly_payments WHERE household_id = ? ORDER BY year DESC, month DESC')
    .all(householdId) as MonthlyPayment[]

  return res.json(payments)
})

// GET /api/payments/:year/:month
router.get('/:year/:month', (req: Request, res: Response) => {
  const year = parseInt(req.params.year, 10)
  const month = parseInt(req.params.month, 10)
  const householdId = req.session.householdId

  if (isNaN(year) || isNaN(month) || month < 1 || month > 12) {
    return res.status(400).json({ error: 'Ano e mes invalidos' })
  }

  const payment = getOrCreateMonthlyPayment(year, month, householdId!)
  const calculation = calculateMonthlyPayment(year, month, householdId!)

  return res.json({
    payment,
    sessions: calculation.sessions,
    breakdown: {
      totalMinutes: calculation.totalMinutes,
      totalHours: Math.round((calculation.totalMinutes / 60) * 100) / 100,
      totalAmount: calculation.totalAmount,
      sessionsCount: calculation.sessions.length,
      rates: calculation.rates,
    },
  })
})

// PUT /api/payments/:year/:month/mark-paid
router.put('/:year/:month/mark-paid', (req: Request, res: Response) => {
  const year = parseInt(req.params.year, 10)
  const month = parseInt(req.params.month, 10)
  const householdId = req.session.householdId

  if (isNaN(year) || isNaN(month) || month < 1 || month > 12) {
    return res.status(400).json({ error: 'Ano e mes invalidos' })
  }

  const db = getDb()
  const payment = getOrCreateMonthlyPayment(year, month, householdId!)

  if (payment.status === 'paid') {
    return res.status(400).json({ error: 'Este pagamento ja esta marcado como pago' })
  }

  const today = new Date()
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`

  db.prepare(
    `UPDATE monthly_payments
     SET status = 'paid', paid_date = ?, paid_by_user_id = ?, notes = ?, updated_at = datetime('now')
     WHERE household_id = ? AND year = ? AND month = ?`
  ).run(todayStr, req.session.userId, req.body.notes || null, householdId, year, month)

  const updated = db
    .prepare('SELECT * FROM monthly_payments WHERE household_id = ? AND year = ? AND month = ?')
    .get(householdId, year, month) as MonthlyPayment

  return res.json(updated)
})

// GET /api/payments/:year/:month/export-xlsx
router.get('/:year/:month/export-xlsx', async (req: Request, res: Response) => {
  const year = parseInt(req.params.year, 10)
  const month = parseInt(req.params.month, 10)
  const householdId = req.session.householdId

  if (isNaN(year) || isNaN(month) || month < 1 || month > 12) {
    return res.status(400).json({ error: 'Ano e mes invalidos' })
  }

  const db = getDb()
  const payment = getOrCreateMonthlyPayment(year, month, householdId!)
  const calculation = calculateMonthlyPayment(year, month, householdId!)
  const worker = db
    .prepare('SELECT * FROM worker_profile WHERE household_id = ? LIMIT 1')
    .get(householdId) as WorkerProfile | undefined

  const monthNames = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
  ]
  const monthName = monthNames[month - 1]

  const workbook = new ExcelJS.Workbook()
  workbook.creator = 'Casa App'
  workbook.created = new Date()

  const sheet = workbook.addWorksheet(`${monthName} ${year}`)

  // -- Header --
  sheet.mergeCells('A1:F1')
  const titleCell = sheet.getCell('A1')
  titleCell.value = `Resumo Mensal - ${monthName} ${year}`
  titleCell.font = { size: 16, bold: true, color: { argb: 'FF1C2B23' } }
  titleCell.alignment = { horizontal: 'center' }

  // Worker info
  if (worker) {
    sheet.mergeCells('A2:F2')
    const workerCell = sheet.getCell('A2')
    workerCell.value = `Trabalhadora: ${worker.full_name}${worker.nif ? ` | NIF: ${worker.nif}` : ''}`
    workerCell.font = { size: 11, color: { argb: 'FF666666' } }
    workerCell.alignment = { horizontal: 'center' }
  }

  // -- Summary section --
  const summaryStart = worker ? 4 : 3
  sheet.getCell(`A${summaryStart}`).value = 'Resumo'
  sheet.getCell(`A${summaryStart}`).font = { size: 13, bold: true }

  const totalHours = Math.round((calculation.totalMinutes / 60) * 100) / 100
  const summaryData = [
    ['Total Sessões', calculation.sessions.length],
    ['Total Horas', `${totalHours}h`],
    ['Total Minutos', calculation.totalMinutes],
    ['Valor Total', calculation.totalAmount],
    ['Estado', payment.status === 'paid' ? 'Pago' : 'Pendente'],
    ['Data Vencimento', payment.due_date],
  ]
  if (payment.paid_date) {
    summaryData.push(['Data Pagamento', payment.paid_date])
  }

  let row = summaryStart + 1
  for (const [label, value] of summaryData) {
    sheet.getCell(`A${row}`).value = label as string
    sheet.getCell(`A${row}`).font = { bold: true, color: { argb: 'FF444444' } }
    const valCell = sheet.getCell(`B${row}`)
    if (label === 'Valor Total') {
      valCell.value = value as number
      valCell.numFmt = '#,##0.00 €'
    } else {
      valCell.value = value as string | number
    }
    row++
  }

  // -- Sessions table --
  row += 1
  sheet.getCell(`A${row}`).value = 'Sessões de Trabalho'
  sheet.getCell(`A${row}`).font = { size: 13, bold: true }
  row++

  // Table headers
  const headers = ['Data', 'Início', 'Fim', 'Duração (min)', 'Trabalhadores', 'Valor (€)']
  const headerRow = sheet.getRow(row)
  headers.forEach((h, i) => {
    const cell = headerRow.getCell(i + 1)
    cell.value = h
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } }
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1C6B3E' } }
    cell.alignment = { horizontal: 'center' }
    cell.border = {
      bottom: { style: 'thin', color: { argb: 'FF1C6B3E' } },
    }
  })
  row++

  // Table data
  for (const session of calculation.sessions) {
    let applicableRate = 0
    for (const r of calculation.rates) {
      if (r.effective_from <= session.date) {
        applicableRate = r.rate
      } else {
        break
      }
    }
    const workers = session.worker_count || 1
    const sessionValue =
      Math.round((session.duration_minutes * workers / 60) * applicableRate * 100) / 100

    const dataRow = sheet.getRow(row)
    dataRow.getCell(1).value = session.date
    dataRow.getCell(2).value = session.start_time
    dataRow.getCell(3).value = session.end_time
    dataRow.getCell(4).value = session.duration_minutes
    dataRow.getCell(4).alignment = { horizontal: 'center' }
    dataRow.getCell(5).value = workers
    dataRow.getCell(5).alignment = { horizontal: 'center' }
    dataRow.getCell(6).value = sessionValue
    dataRow.getCell(6).numFmt = '#,##0.00 €'

    if (row % 2 === 0) {
      for (let i = 1; i <= 6; i++) {
        dataRow.getCell(i).fill = {
          type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF5F5F5' },
        }
      }
    }
    row++
  }

  // Column widths
  sheet.getColumn(1).width = 14
  sheet.getColumn(2).width = 10
  sheet.getColumn(3).width = 10
  sheet.getColumn(4).width = 16
  sheet.getColumn(5).width = 14
  sheet.getColumn(6).width = 14

  // Send file
  const filename = `resumo_${year}_${String(month).padStart(2, '0')}.xlsx`
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`)

  await workbook.xlsx.write(res)
  res.end()
})

export default router
