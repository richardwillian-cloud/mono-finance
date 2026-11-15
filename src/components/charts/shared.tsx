import type { CurrencyCode } from '@/types'
import { formatMoney } from '@/utils/money'

export const COLORS = {
  income: '#3FB984',
  expense: '#E8606B',
  brand: '#3478F6',
  grid: 'rgba(255,255,255,0.06)',
  axis: '#8995A8',
} as const

export const axisProps = {
  stroke: COLORS.axis,
  tick: { fill: COLORS.axis, fontSize: 11 },
  tickLine: false,
  axisLine: false,
} as const

interface TipItem {
  name?: string | number
  value?: number | string
  color?: string
  dataKey?: string | number
}

/** Tooltip escuro padrão. O Recharts injeta `active`, `payload` e `label`. */
export function ChartTooltip({
  active,
  payload,
  label,
  currency,
}: {
  active?: boolean
  payload?: readonly TipItem[]
  label?: string | number
  currency: CurrencyCode
}) {
  if (!active || !payload || payload.length === 0) return null
  return (
    <div className="min-w-36 rounded-lg border border-line-strong bg-elevated px-3 py-2.5 text-xs shadow-pop">
      {label !== undefined && label !== '' && <p className="mb-1.5 font-medium text-fg">{label}</p>}
      <ul className="space-y-1">
        {payload.map((p) => (
          <li key={String(p.dataKey ?? p.name)} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-muted">
              <span aria-hidden className="size-2 rounded-full" style={{ backgroundColor: p.color }} />
              {p.name}
            </span>
            <span className="num font-medium text-fg">{formatMoney(Number(p.value ?? 0), currency)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
