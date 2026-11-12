import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import type { CurrencyCode } from '@/types'
import type { CategorySlice } from '@/utils/finance'
import { formatMoney, formatPercent } from '@/utils/money'
import { ChartTooltip } from './shared'

/** Agrupa categorias pequenas em "Outras" para o gráfico continuar legível. */
function condense(slices: CategorySlice[], max = 6): CategorySlice[] {
  if (slices.length <= max) return slices
  const head = slices.slice(0, max - 1)
  const rest = slices.slice(max - 1)
  const total = rest.reduce((s, c) => s + c.total, 0)
  const count = rest.reduce((s, c) => s + c.count, 0)
  const percent = rest.reduce((s, c) => s + c.percent, 0)
  return [...head, { categoryId: 'others', name: 'Outras', color: '#5B6678', total, count, percent }]
}

export default function CategoryDonut({
  slices,
  currency,
  centerLabel = 'Total',
}: {
  slices: CategorySlice[]
  currency: CurrencyCode
  centerLabel?: string
}) {
  const data = condense(slices)
  const total = slices.reduce((s, c) => s + c.total, 0)

  return (
    <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center xl:flex-col xl:items-stretch">
      <div
        role="img"
        aria-label={`Gráfico de rosca com a distribuição por categoria. Total: ${formatMoney(total, currency)}`}
        className="relative mx-auto h-[190px] w-[190px] shrink-0"
      >
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="total"
              nameKey="name"
              innerRadius={62}
              outerRadius={88}
              paddingAngle={data.length > 1 ? 2 : 0}
              stroke="none"
              isAnimationActive={false}
            >
              {data.map((s) => (
                <Cell key={s.categoryId} fill={s.color} />
              ))}
            </Pie>
            <Tooltip content={<ChartTooltip currency={currency} />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-xs text-muted">{centerLabel}</span>
          <span className="num max-w-[7.5rem] truncate text-base font-semibold">{formatMoney(total, currency)}</span>
        </div>
      </div>

      <ul className="min-w-0 flex-1 space-y-2.5">
        {data.map((s) => (
          <li key={s.categoryId} className="flex items-center gap-2.5 text-sm">
            <span aria-hidden className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: s.color }} />
            <span className="min-w-0 flex-1 truncate">{s.name}</span>
            <span className="num text-muted">{formatPercent(s.percent)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
