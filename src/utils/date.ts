import type { ISODate } from '@/types'

/**
 * Datas do app são strings "AAAA-MM-DD" (sem fuso horário), exatamente como a coluna
 * `date` do banco. Isso evita o erro clássico de "dia anterior" causado por UTC.
 */

const pad2 = (n: number) => String(n).padStart(2, '0')
const pad4 = (n: number) => String(n).padStart(4, '0')

export function toISO(d: Date): ISODate {
  return `${pad4(d.getFullYear())}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
}

export function fromISO(iso: ISODate): Date {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function todayISO(): ISODate {
  return toISO(new Date())
}

export function isValidISO(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const d = fromISO(value)
  return toISO(d) === value && d.getFullYear() >= 1900 && d.getFullYear() <= 2200
}

export function addDays(iso: ISODate, n: number): ISODate {
  const d = fromISO(iso)
  d.setDate(d.getDate() + n)
  return toISO(d)
}

/** Soma meses mantendo o "dia do mês" quando possível (31/01 + 1 mês = 28/02 ou 29/02). */
export function addMonths(iso: ISODate, n: number): ISODate {
  const [y, m, d] = iso.split('-').map(Number)
  const total = y * 12 + (m - 1) + n
  const ny = Math.floor(total / 12)
  const nm = ((total % 12) + 12) % 12
  const lastDay = new Date(ny, nm + 1, 0).getDate()
  return `${pad4(ny)}-${pad2(nm + 1)}-${pad2(Math.min(d, lastDay))}`
}

export function startOfWeek(iso: ISODate): ISODate {
  const d = fromISO(iso)
  d.setDate(d.getDate() - d.getDay()) // semana começa no domingo
  return toISO(d)
}

export function endOfWeek(iso: ISODate): ISODate {
  return addDays(startOfWeek(iso), 6)
}

export function startOfMonth(iso: ISODate): ISODate {
  return `${iso.slice(0, 7)}-01`
}

export function endOfMonth(iso: ISODate): ISODate {
  const [y, m] = iso.split('-').map(Number)
  return toISO(new Date(y, m, 0))
}

export function startOfYear(iso: ISODate): ISODate {
  return `${iso.slice(0, 4)}-01-01`
}

export function endOfYear(iso: ISODate): ISODate {
  return `${iso.slice(0, 4)}-12-31`
}

/** Quantidade de dias entre duas datas (inclusivo nas duas pontas). 01→01 = 1. */
export function daysInclusive(start: ISODate, end: ISODate): number {
  const ms = fromISO(end).getTime() - fromISO(start).getTime()
  return Math.round(ms / 86_400_000) + 1
}

/** "2026-11-05" → "05/11/2026" */
export function formatDateBR(iso: ISODate): string {
  return `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`
}

/** "2026-11-05" → "05/11" */
export function formatDayMonth(iso: ISODate): string {
  return `${iso.slice(8, 10)}/${iso.slice(5, 7)}`
}

const monthYearFmt = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' })
const monthShortFmt = new Intl.DateTimeFormat('pt-BR', { month: 'short', year: '2-digit' })

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

/** "2026-11-05" → "Novembro de 2026" */
export function formatMonthYear(iso: ISODate): string {
  return capitalize(monthYearFmt.format(fromISO(iso)))
}

/** "2026-11-05" → "nov. de 26" → normalizado para "nov/26" */
export function formatMonthShort(iso: ISODate): string {
  return monthShortFmt
    .format(fromISO(iso))
    .replace(/\s*de\s*/, '/')
    .replace('.', '')
}

const weekdayFmt = new Intl.DateTimeFormat('pt-BR', { weekday: 'long' })
export function formatWeekday(iso: ISODate): string {
  return capitalize(weekdayFmt.format(fromISO(iso)))
}

/** Hoje, Ontem ou a data formatada. */
export function formatRelativeDay(iso: ISODate, today: ISODate = todayISO()): string {
  if (iso === today) return 'Hoje'
  if (iso === addDays(today, -1)) return 'Ontem'
  return formatDateBR(iso)
}
