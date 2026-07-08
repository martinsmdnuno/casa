// Cálculo de horas-pessoa e valor (espelha server/src/lib/calc.ts).

export function durationMinutes(checkIn: string | Date, checkOut: string | Date): number {
  const ms = new Date(checkOut).getTime() - new Date(checkIn).getTime()
  return ms / 60000
}

export function roundMinutes(minutes: number, step = 5): number {
  if (step <= 0) return Math.round(minutes)
  return Math.round(minutes / step) * step
}

export function personHours(minutes: number, numPeople: number, step = 5): number {
  return (roundMinutes(minutes, step) / 60) * numPeople
}

export function sessionAmount(minutes: number, numPeople: number, rate: number, step = 5): number {
  return personHours(minutes, numPeople, step) * rate
}
