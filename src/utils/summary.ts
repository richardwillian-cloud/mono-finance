import type { CategorySlice, Totals } from './finance'
import { formatPercent } from './money'
import { percentChange } from './finance'

/** Frases do "Resumo financeiro", montadas só com números reais do período. */
export function buildSummary(p: {
  label: string
  totals: Totals
  previous: Totals
  topExpense?: CategorySlice
  fmt: (cents: number) => string
}): string[] {
  const { label, totals, previous, topExpense, fmt } = p
  const lines: string[] = []

  if (totals.count === 0) {
    return [`Ainda não há movimentações em ${label}. Cadastre uma receita ou despesa para ver seu resumo aqui.`]
  }

  const result = totals.net >= 0 ? 'positivo' : 'negativo'
  lines.push(
    `Em ${label}, você recebeu ${fmt(totals.income)} e gastou ${fmt(totals.expense)}, com resultado ${result} de ${fmt(Math.abs(totals.net))}.`,
  )

  if (topExpense) {
    lines.push(
      `A categoria que mais pesou foi ${topExpense.name}: ${fmt(topExpense.total)} (${formatPercent(topExpense.percent)} das despesas).`,
    )
  }

  const change = percentChange(totals.expense, previous.expense)
  if (change !== null && previous.expense > 0 && totals.expense > 0 && Math.abs(change) >= 0.5) {
    lines.push(
      `Seus gastos ${change > 0 ? 'aumentaram' : 'diminuíram'} ${formatPercent(Math.abs(change))} em relação ao período anterior.`,
    )
  }

  if (totals.pendingExpense > 0 || totals.pendingIncome > 0) {
    const parts: string[] = []
    if (totals.pendingExpense > 0) parts.push(`${fmt(totals.pendingExpense)} a pagar`)
    if (totals.pendingIncome > 0) parts.push(`${fmt(totals.pendingIncome)} a receber`)
    lines.push(`Ainda pendente neste período: ${parts.join(' e ')} (não entram no saldo até serem concluídos).`)
  }

  return lines
}
