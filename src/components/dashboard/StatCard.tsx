import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react'
import type { ReactNode } from 'react'
import { Hint } from '@/components/ui/Field'
import { percentChange } from '@/utils/finance'
import { formatPercent } from '@/utils/money'
import { cn } from '@/utils/cn'

type Tone = 'brand' | 'income' | 'expense' | 'neutral'

const iconTone: Record<Tone, string> = {
  brand: 'bg-brand/15 text-brand',
  income: 'bg-income/15 text-income',
  expense: 'bg-expense/15 text-expense',
  neutral: 'bg-white/8 text-muted',
}

export function Delta({ current, previous, inverse }: { current: number; previous: number; inverse?: boolean }) {
  const change = percentChange(current, previous)
  if (change === null) {
    return <span className="text-xs text-muted">Sem dados no período anterior</span>
  }
  if (Math.abs(change) < 0.05) {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-muted">
        <Minus className="size-3.5" /> Igual ao período anterior
      </span>
    )
  }
  const up = change > 0
  const good = inverse ? !up : up
  return (
    <span className={cn('inline-flex items-center gap-1 text-xs font-medium', good ? 'text-income' : 'text-expense')}>
      {up ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}
      {formatPercent(Math.abs(change))}
      <span className="font-normal text-muted">vs. período anterior</span>
    </span>
  )
}

export function StatCard({
  title,
  value,
  icon,
  tone = 'neutral',
  tooltip,
  footer,
  valueClassName,
  highlight,
}: {
  title: string
  value: string
  icon: ReactNode
  tone?: Tone
  tooltip?: string
  footer?: ReactNode
  valueClassName?: string
  highlight?: boolean
}) {
  return (
    <article
      className={cn(
        'surface-card relative overflow-hidden p-5',
        highlight && 'border-brand/30 bg-gradient-to-br from-brand/[0.14] via-surface to-surface',
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-1 text-sm text-muted">
          {title}
          {tooltip && <Hint text={tooltip} />}
        </div>
        <span className={cn('grid size-9 shrink-0 place-items-center rounded-xl', iconTone[tone])}>{icon}</span>
      </div>
      <p className={cn('num mt-3 truncate text-[1.65rem] font-semibold leading-tight tracking-tight', valueClassName)}>
        {value}
      </p>
      {footer && <div className="mt-2 min-h-5">{footer}</div>}
    </article>
  )
}
