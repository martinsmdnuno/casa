import { getDb } from '../db/connection'
import { AppSettings, Setting } from '../types'

export function getSettings(): AppSettings {
  const db = getDb()
  const rows = db.prepare('SELECT key, value FROM settings').all() as Setting[]
  const map = rows.reduce(
    (acc, s) => ({ ...acc, [s.key]: s.value }),
    {} as Record<string, string>
  )
  return {
    hourly_rate: parseFloat(map.hourly_rate ?? '0') || 0,
    calc_mode: map.calc_mode ?? 'hour_person',
    round_minutes: parseInt(map.round_minutes ?? '5', 10) || 5,
  }
}
