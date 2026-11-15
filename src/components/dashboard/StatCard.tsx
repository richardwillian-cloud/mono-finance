import type { ReactNode } from 'react'
import { Hint } from '@/components/ui/Field'
import { percentChange } from '@/utils/finance'
import { formatPercent } from '@/utils/money'
import { cn } from '@/utils/cn'

/** Variação em texto simples: "+12,3% em relação ao período anterior". Sem seta, sem pílula. */
export function Delta({ current, previous, inverse }: { current: number; previous: number; inverse?: boolean }) {
  const change = percentChange(current, previous)
  if (change === null) {
    return <span className="text-xs text-muted">Sem base de comparação no período anterior</span>
  }
  if (Math.abs(change) < 0.05) {
    return <span className="text-xs text-muted">Igual ao período anterior</span>
  }
  const good = inverse ? change < 0 : change > 0
  return (
    <span className="text-xs text-muted">
      <span className={cn('num font-medium', good ? 'text-income' : 'text-expense')}>{formatPercent(change, true)}</span>{' '}
      em relação ao período anterior
    </span>
  )
}

export function StatCard({
  title,
  value,
  tooltip,
  footer,
  valueClassName,
}: {
  title: string
  value: string
  tooltip?: string
  footer?: ReactNode
  valueClassName?: string
}) {
  return (
    <article className="surface-card p-5">
      <div className="flex items-center gap-1 text-sm text-muted">
        {title}
        {tooltip && <Hint text={tooltip} />}
      </div>
      <p className={cn('num mt-2 truncate text-2xl font-semibold leading-tight', valueClassName)}>{value}</p>
      {footer && <div className="mt-2 min-h-5">{footer}</div>}
    </article>
  )
}
