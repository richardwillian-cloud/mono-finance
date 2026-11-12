/**
 * Regras financeiras PURAS (sem React, sem Supabase) — fáceis de testar.
 *
 * Regra de ouro do saldo:
 *   saldo atual = saldo inicial + receitas CONCLUÍDAS − despesas CONCLUÍDAS
 * Transações pendentes nunca entram em saldo, receitas, despesas ou resultado;
 * elas aparecem separadas ("a receber" / "a pagar").
 */
import type {
  Budget,
  Category,
  DateRange,
  ISODate,
  Transaction,
  TransactionType,
} from '@/types'
import {
  addDays,
  addMonths,
  endOfMonth,
  formatDayMonth,
  formatMonthShort,
  startOfMonth,
} from './date'

export function inRange(date: ISODate, range: DateRange): boolean {
  return date >= range.start && date <= range.end
}

export function isCompleted(t: Pick<Transaction, 'status'>): boolean {
  return t.status === 'completed'
}

function signed(t: Pick<Transaction, 'type' | 'amount_cents'>): number {
  return t.type === 'income' ? t.amount_cents : -t.amount_cents
}

/** Saldo atual considerando TODAS as transações concluídas (independe de filtros). */
export function currentBalance(initialCents: number, txs: readonly Transaction[]): number {
  let balance = initialCents
  for (const t of txs) if (isCompleted(t)) balance += signed(t)
  return balance
}

export interface Totals {
  income: number
  expense: number
  net: number
  pendingIncome: number
  pendingExpense: number
  /** Quantidade de transações (concluídas + pendentes) no intervalo. */
  count: number
  largestExpense: number
}

export function computeTotals(txs: readonly Transaction[], range?: DateRange): Totals {
  const totals: Totals = {
    income: 0,
    expense: 0,
    net: 0,
    pendingIncome: 0,
    pendingExpense: 0,
    count: 0,
    largestExpense: 0,
  }
  for (const t of txs) {
    if (range && !inRange(t.date, range)) continue
    totals.count++
    if (isCompleted(t)) {
      if (t.type === 'income') totals.income += t.amount_cents
      else {
        totals.expense += t.amount_cents
        if (t.amount_cents > totals.largestExpense) totals.largestExpense = t.amount_cents
      }
    } else if (t.type === 'income') totals.pendingIncome += t.amount_cents
    else totals.pendingExpense += t.amount_cents
  }
  totals.net = totals.income - totals.expense
  return totals
}

/** Variação percentual. Retorna null quando não há base de comparação (anterior = 0). */
export function percentChange(current: number, previous: number): number | null {
  if (previous === 0) return current === 0 ? 0 : null
  return ((current - previous) / Math.abs(previous)) * 100
}

/** Taxa de poupança: quanto da receita sobrou. null se não houve receita. */
export function savingsRate(totals: Pick<Totals, 'income' | 'net'>): number | null {
  if (totals.income <= 0) return null
  return (totals.net / totals.income) * 100
}

// ---------------------------------------------------------------------------
// Categorias
// ---------------------------------------------------------------------------

export interface CategorySlice {
  categoryId: string
  name: string
  color: string
  total: number
  count: number
  percent: number
}

export function categoryBreakdown(
  txs: readonly Transaction[],
  categories: readonly Category[],
  type: TransactionType,
  range?: DateRange,
): CategorySlice[] {
  const byId = new Map(categories.map((c) => [c.id, c]))
  const acc = new Map<string, { total: number; count: number }>()
  let grand = 0
  for (const t of txs) {
    if (t.type !== type || !isCompleted(t)) continue
    if (range && !inRange(t.date, range)) continue
    const cur = acc.get(t.category_id) ?? { total: 0, count: 0 }
    cur.total += t.amount_cents
    cur.count++
    acc.set(t.category_id, cur)
    grand += t.amount_cents
  }
  return [...acc.entries()]
    .map(([categoryId, v]) => {
      const cat = byId.get(categoryId)
      return {
        categoryId,
        name: cat?.name ?? 'Sem categoria',
        color: cat?.color ?? '#8995A8',
        total: v.total,
        count: v.count,
        percent: grand > 0 ? (v.total / grand) * 100 : 0,
      }
    })
    .sort((a, b) => b.total - a.total)
}

// ---------------------------------------------------------------------------
// Séries para gráficos
// ---------------------------------------------------------------------------

export interface SeriesPoint {
  key: string
  label: string
  income: number
  expense: number
  net: number
  /** Saldo acumulado ao final do ponto (inclui o saldo inicial e tudo que veio antes). */
  balance: number
}

function* bucketKeys(range: DateRange, granularity: 'day' | 'month'): Generator<string> {
  if (granularity === 'day') {
    for (let d = range.start; d <= range.end; d = addDays(d, 1)) yield d
  } else {
    for (let d = startOfMonth(range.start); d <= range.end; d = addMonths(d, 1)) yield d.slice(0, 7)
  }
}

export function buildSeries(
  txs: readonly Transaction[],
  range: DateRange,
  granularity: 'day' | 'month',
  initialBalanceCents: number,
): SeriesPoint[] {
  const points = new Map<string, SeriesPoint>()
  for (const key of bucketKeys(range, granularity)) {
    points.set(key, {
      key,
      label: granularity === 'day' ? formatDayMonth(key) : formatMonthShort(`${key}-01`),
      income: 0,
      expense: 0,
      net: 0,
      balance: 0,
    })
  }

  let opening = initialBalanceCents
  for (const t of txs) {
    if (!isCompleted(t)) continue
    if (t.date < range.start) {
      opening += signed(t)
      continue
    }
    if (t.date > range.end) continue
    const p = points.get(granularity === 'day' ? t.date : t.date.slice(0, 7))
    if (!p) continue
    if (t.type === 'income') p.income += t.amount_cents
    else p.expense += t.amount_cents
  }

  let running = opening
  const result: SeriesPoint[] = []
  for (const p of points.values()) {
    p.net = p.income - p.expense
    running += p.net
    p.balance = running
    result.push(p)
  }
  return result
}

/** Últimos `count` meses terminando no mês de `endDate`. */
export function monthlyHistory(
  txs: readonly Transaction[],
  endDate: ISODate,
  count = 12,
): SeriesPoint[] {
  const start = addMonths(startOfMonth(endDate), -(count - 1))
  return buildSeries(txs, { start, end: endOfMonth(endDate) }, 'month', 0)
}

// ---------------------------------------------------------------------------
// Orçamentos
// ---------------------------------------------------------------------------

export type BudgetState = 'ok' | 'warning' | 'exceeded'

export interface BudgetProgress {
  budget: Budget
  category: Category | undefined
  spent: number
  pending: number
  limit: number
  percent: number
  remaining: number
  state: BudgetState
}

export function budgetState(spent: number, limit: number, alertPercent: number): BudgetState {
  if (limit <= 0) return 'ok'
  if (spent > limit) return 'exceeded'
  return (spent / limit) * 100 >= alertPercent ? 'warning' : 'ok'
}

/** Gasto por categoria dentro de um mês (concluídas e pendentes separadas). */
export function monthSpending(
  txs: readonly Transaction[],
  monthAnchor: ISODate,
): Map<string, { completed: number; pending: number }> {
  const range = { start: startOfMonth(monthAnchor), end: endOfMonth(monthAnchor) }
  const map = new Map<string, { completed: number; pending: number }>()
  for (const t of txs) {
    if (t.type !== 'expense' || !inRange(t.date, range)) continue
    const cur = map.get(t.category_id) ?? { completed: 0, pending: 0 }
    if (isCompleted(t)) cur.completed += t.amount_cents
    else cur.pending += t.amount_cents
    map.set(t.category_id, cur)
  }
  return map
}

export function buildBudgetProgress(
  budgets: readonly Budget[],
  categories: readonly Category[],
  txs: readonly Transaction[],
  monthAnchor: ISODate,
  alertPercent: number,
): BudgetProgress[] {
  const spending = monthSpending(txs, monthAnchor)
  const byId = new Map(categories.map((c) => [c.id, c]))
  return budgets.map((budget) => {
    const s = spending.get(budget.category_id) ?? { completed: 0, pending: 0 }
    return {
      budget,
      category: byId.get(budget.category_id),
      spent: s.completed,
      pending: s.pending,
      limit: budget.limit_cents,
      percent: budget.limit_cents > 0 ? (s.completed / budget.limit_cents) * 100 : 0,
      remaining: budget.limit_cents - s.completed,
      state: budgetState(s.completed, budget.limit_cents, alertPercent),
    }
  })
}

// ---------------------------------------------------------------------------
// Busca (sem diferenciar acentos / maiúsculas)
// ---------------------------------------------------------------------------

export function normalizeText(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
}

export type SortKey = 'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc'

export function sortTransactions(txs: Transaction[], sort: SortKey): Transaction[] {
  const copy = [...txs]
  copy.sort((a, b) => {
    switch (sort) {
      case 'date-asc':
        return a.date.localeCompare(b.date) || a.created_at.localeCompare(b.created_at)
      case 'amount-desc':
        return b.amount_cents - a.amount_cents || b.date.localeCompare(a.date)
      case 'amount-asc':
        return a.amount_cents - b.amount_cents || b.date.localeCompare(a.date)
      default:
        return b.date.localeCompare(a.date) || b.created_at.localeCompare(a.created_at)
    }
  })
  return copy
}
