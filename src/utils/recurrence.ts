import type { Frequency, ISODate, RecurringRule } from '@/types'
import { addDays, addMonths } from './date'

type RuleDates = Pick<RecurringRule, 'start_date' | 'frequency' | 'end_date' | 'generated_until'>

/** Data da n-ésima ocorrência (n = 0 é a própria data de início). Sempre calculada a partir do início para não "derivar" (ex.: dia 31). */
export function occurrenceDate(start: ISODate, frequency: Frequency, n: number): ISODate {
  switch (frequency) {
    case 'weekly':
      return addDays(start, 7 * n)
    case 'monthly':
      return addMonths(start, n)
    case 'yearly':
      return addMonths(start, 12 * n)
  }
}

/**
 * Ocorrências que já venceram (≤ hoje e ≤ data final) e ainda não foram geradas
 * (> generated_until). O limite evita laços gigantes se a data de início for muito antiga.
 */
export function dueOccurrences(rule: RuleDates, today: ISODate, cap = 500): ISODate[] {
  const limit = rule.end_date && rule.end_date < today ? rule.end_date : today
  const out: ISODate[] = []
  for (let n = 0; ; n++) {
    const date = occurrenceDate(rule.start_date, rule.frequency, n)
    if (date > limit) break
    if (rule.generated_until && date <= rule.generated_until) continue
    out.push(date)
    if (out.length >= cap) break
  }
  return out
}

/** Próxima data futura (> hoje) em que a regra vai gerar um lançamento, ou null se já terminou. */
export function nextOccurrence(rule: RuleDates, today: ISODate): ISODate | null {
  for (let n = 0; n < 5000; n++) {
    const date = occurrenceDate(rule.start_date, rule.frequency, n)
    if (rule.end_date && date > rule.end_date) return null
    if (date > today) return date
  }
  return null
}
