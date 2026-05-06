import { Router, Request, Response } from 'express'
import { requireAuth } from '../middleware/auth'
import { getPortugueseHolidays } from '../services/holidays.service'
import { getLastBusinessDay } from '../services/businessDay.service'

const router = Router()
router.use(requireAuth)

// GET /api/holidays/:year
router.get('/:year', (req: Request, res: Response) => {
  const year = parseInt(req.params.year, 10)

  if (isNaN(year) || year < 2000 || year > 2100) {
    return res.status(400).json({ error: 'Ano invalido' })
  }

  const holidays = getPortugueseHolidays(year)
  return res.json(holidays)
})

// GET /api/holidays/business-day/last/:year/:month
router.get('/business-day/last/:year/:month', (req: Request, res: Response) => {
  const year = parseInt(req.params.year, 10)
  const month = parseInt(req.params.month, 10)

  if (isNaN(year) || isNaN(month) || month < 1 || month > 12) {
    return res.status(400).json({ error: 'Ano e mes invalidos' })
  }

  const lastBusinessDay = getLastBusinessDay(year, month)
  return res.json({ date: lastBusinessDay })
})

export default router
