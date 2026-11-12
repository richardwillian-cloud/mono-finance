import { useCallback, useMemo } from 'react'
import { useDataStore } from '@/stores/data.store'
import { usePeriodStore } from '@/stores/period.store'
import type { CurrencyCode } from '@/types'
import { todayISO } from '@/utils/date'
import {
  buildSeries,
  categoryBreakdown,
  computeTotals,
  currentBalance,
  monthlyHistory,
} from '@/utils/finance'
import { formatMoney } from '@/utils/money'
import {
  getChartRange,
  getGranularity,
  getPreviousRange,
  getRange,
  periodLabel,
  type PeriodState,
} from '@/utils/period'

export function useCurrency(): CurrencyCode {
  return useDataStore((s) => s.profile?.currency ?? 'BRL')
}

/** Devolve uma função que formata centavos na moeda escolhida pela pessoa. */
export function useMoney() {
  const currency = useCurrency()
  return useCallback((cents: number) => formatMoney(cents, currency), [currency])
}

export function usePeriod(): PeriodState & { range: ReturnType<typeof getRange>; label: string } {
  const preset = usePeriodStore((s) => s.preset)
  const anchor = usePeriodStore((s) => s.anchor)
  const customStart = usePeriodStore((s) => s.customStart)
  const customEnd = usePeriodStore((s) => s.customEnd)
  return useMemo(() => {
    const state: PeriodState = { preset, anchor, customStart, customEnd }
    return { ...state, range: getRange(state), label: periodLabel(state) }
  }, [preset, anchor, customStart, customEnd])
}

/** Todos os números e séries do dashboard/relatórios, calculados a partir dos dados reais. */
export function useFinance() {
  const profile = useDataStore((s) => s.profile)
  const transactions = useDataStore((s) => s.transactions)
  const categories = useDataStore((s) => s.categories)
  const period = usePeriod()

  return useMemo(() => {
    const state: PeriodState = {
      preset: period.preset,
      anchor: period.anchor,
      customStart: period.customStart,
      customEnd: period.customEnd,
    }
    const initial = profile?.initial_balance_cents ?? 0
    const range = period.range
    const previousRange = getPreviousRange(state)
    const chartRange = getChartRange(state)
    const granularity = getGranularity(chartRange)

    return {
      range,
      previousRange,
      label: period.label,
      balance: currentBalance(initial, transactions),
      totals: computeTotals(transactions, range),
      previousTotals: computeTotals(transactions, previousRange),
      series: buildSeries(transactions, chartRange, granularity, initial),
      granularity,
      history: monthlyHistory(transactions, todayISO(), 12),
      expenseBreakdown: categoryBreakdown(transactions, categories, 'expense', range),
      incomeBreakdown: categoryBreakdown(transactions, categories, 'income', range),
      hasTransactions: transactions.length > 0,
    }
  }, [profile?.initial_balance_cents, transactions, categories, period])
}
