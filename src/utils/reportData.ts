import type { Category, DateRange, Transaction } from '@/types'
import { PAYMENT_METHOD_LABELS, STATUS_LABELS, TYPE_LABELS } from '@/data/constants'
import { formatDateBR } from './date'
import { centsToCsvNumber, sanitizeCsvText } from './export'
import { inRange, type CategorySlice, type Totals } from './finance'

export interface ReportData {
  title: string
  rangeLabel: string
  range: DateRange
  totals: Totals
  previousTotals: Totals
  previousLabel: string
  expenseBreakdown: CategorySlice[]
  incomeBreakdown: CategorySlice[]
  transactions: Transaction[]
}

/** Movimentações do período, da mais antiga para a mais recente (ordem natural de extrato). */
export function reportTransactions(txs: readonly Transaction[], range: DateRange): Transaction[] {
  return txs
    .filter((t) => inRange(t.date, range))
    .sort((a, b) => a.date.localeCompare(b.date) || a.created_at.localeCompare(b.created_at))
}

/** Linhas do CSV: resumo no topo e, abaixo, todas as movimentações do período. */
export function buildCsvRows(data: ReportData, categories: readonly Category[]): Array<Array<string | number>> {
  const byId = new Map(categories.map((c) => [c.id, c.name]))
  const rows: Array<Array<string | number>> = [
    ['MONO Finance — Relatório'],
    ['Período', data.rangeLabel],
    ['Receitas concluídas', centsToCsvNumber(data.totals.income)],
    ['Despesas concluídas', centsToCsvNumber(data.totals.expense)],
    ['Resultado líquido', centsToCsvNumber(data.totals.net)],
    ['A receber (pendente)', centsToCsvNumber(data.totals.pendingIncome)],
    ['A pagar (pendente)', centsToCsvNumber(data.totals.pendingExpense)],
    [],
    ['Data', 'Descrição', 'Tipo', 'Categoria', 'Forma de pagamento', 'Situação', 'Valor', 'Observações'],
  ]
  for (const t of data.transactions) {
    rows.push([
      formatDateBR(t.date),
      sanitizeCsvText(t.description),
      TYPE_LABELS[t.type],
      sanitizeCsvText(byId.get(t.category_id) ?? ''),
      PAYMENT_METHOD_LABELS[t.payment_method],
      STATUS_LABELS[t.status],
      centsToCsvNumber(t.type === 'income' ? t.amount_cents : -t.amount_cents),
      sanitizeCsvText(t.notes ?? ''),
    ])
  }
  return rows
}
