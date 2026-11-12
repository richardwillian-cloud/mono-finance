import { lazy, Suspense, type ReactNode } from 'react'
import { BarChart3 } from 'lucide-react'
import { Skeleton } from '@/components/ui/Spinner'

/** Gráficos são carregados sob demanda (a biblioteca de gráficos é a parte mais pesada do app). */
export const IncomeExpenseChart = lazy(() => import('./IncomeExpenseChart'))
export const BalanceChart = lazy(() => import('./BalanceChart'))
export const CategoryDonut = lazy(() => import('./CategoryDonut'))
export const MonthlyHistoryChart = lazy(() => import('./MonthlyHistoryChart'))

export function ChartFrame({
  height = 260,
  empty,
  emptyText = 'Sem dados neste período.',
  children,
}: {
  height?: number
  empty?: boolean
  emptyText?: string
  children: ReactNode
}) {
  if (empty) {
    return (
      <div
        style={{ minHeight: height }}
        className="flex flex-col items-center justify-center gap-2 px-6 text-center text-sm text-muted"
      >
        <BarChart3 aria-hidden className="size-7 opacity-50" />
        {emptyText}
      </div>
    )
  }
  return <Suspense fallback={<Skeleton className="m-5" />}>{children}</Suspense>
}
