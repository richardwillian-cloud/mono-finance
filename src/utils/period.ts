import type { DateRange, ISODate } from '@/types'
import {
  addDays,
  addMonths,
  daysInclusive,
  endOfMonth,
  endOfWeek,
  endOfYear,
  formatDateBR,
  formatMonthYear,
  startOfMonth,
  startOfWeek,
  startOfYear,
  todayISO,
} from './date'

export type PeriodPreset = 'day' | 'week' | 'month' | 'year' | 'custom'

export interface PeriodState {
  preset: PeriodPreset
  /** Data de referência (qualquer dia dentro do período). */
  anchor: ISODate
  customStart: ISODate
  customEnd: ISODate
}

export function defaultPeriod(today: ISODate = todayISO()): PeriodState {
  return {
    preset: 'month',
    anchor: today,
    customStart: startOfMonth(today),
    customEnd: endOfMonth(today),
  }
}

export function getRange(p: PeriodState): DateRange {
  switch (p.preset) {
    case 'day':
      return { start: p.anchor, end: p.anchor }
    case 'week':
      return { start: startOfWeek(p.anchor), end: endOfWeek(p.anchor) }
    case 'month':
      return { start: startOfMonth(p.anchor), end: endOfMonth(p.anchor) }
    case 'year':
      return { start: startOfYear(p.anchor), end: endOfYear(p.anchor) }
    case 'custom': {
      const [start, end] =
        p.customStart <= p.customEnd ? [p.customStart, p.customEnd] : [p.customEnd, p.customStart]
      return { start, end }
    }
  }
}

/** Período imediatamente anterior, de mesma natureza (mês → mês anterior; personalizado → mesma duração). */
export function getPreviousRange(p: PeriodState): DateRange {
  switch (p.preset) {
    case 'day':
      return getRange({ ...p, anchor: addDays(p.anchor, -1) })
    case 'week':
      return getRange({ ...p, anchor: addDays(p.anchor, -7) })
    case 'month':
      return getRange({ ...p, anchor: addMonths(startOfMonth(p.anchor), -1) })
    case 'year':
      return getRange({ ...p, anchor: addMonths(p.anchor, -12) })
    case 'custom': {
      const r = getRange(p)
      const len = daysInclusive(r.start, r.end)
      return { start: addDays(r.start, -len), end: addDays(r.start, -1) }
    }
  }
}

/** Avança (+1) ou recua (-1) um período. */
export function shiftPeriod(p: PeriodState, dir: 1 | -1): PeriodState {
  switch (p.preset) {
    case 'day':
      return { ...p, anchor: addDays(p.anchor, dir) }
    case 'week':
      return { ...p, anchor: addDays(p.anchor, 7 * dir) }
    case 'month':
      return { ...p, anchor: addMonths(startOfMonth(p.anchor), dir) }
    case 'year':
      return { ...p, anchor: addMonths(p.anchor, 12 * dir) }
    case 'custom': {
      const r = getRange(p)
      const len = daysInclusive(r.start, r.end)
      return {
        ...p,
        customStart: addDays(r.start, len * dir),
        customEnd: addDays(r.end, len * dir),
      }
    }
  }
}

export function periodLabel(p: PeriodState): string {
  const r = getRange(p)
  switch (p.preset) {
    case 'day':
      return formatDateBR(r.start)
    case 'week':
      return `${formatDateBR(r.start)} a ${formatDateBR(r.end)}`
    case 'month':
      return formatMonthYear(r.start)
    case 'year':
      return r.start.slice(0, 4)
    case 'custom':
      return `${formatDateBR(r.start)} a ${formatDateBR(r.end)}`
  }
}

/**
 * Intervalo usado nos gráficos de evolução. Para "dia" usamos os 7 dias que terminam nele,
 * pois um gráfico com um único ponto não mostra evolução nenhuma.
 */
export function getChartRange(p: PeriodState): DateRange {
  if (p.preset === 'day') return { start: addDays(p.anchor, -6), end: p.anchor }
  return getRange(p)
}

/** Dias → granularidade do gráfico. */
export function getGranularity(range: DateRange): 'day' | 'month' {
  return daysInclusive(range.start, range.end) <= 62 ? 'day' : 'month'
}
