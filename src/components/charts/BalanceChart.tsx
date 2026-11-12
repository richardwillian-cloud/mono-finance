import { Area, AreaChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { CurrencyCode } from '@/types'
import type { SeriesPoint } from '@/utils/finance'
import { formatMoneyCompact } from '@/utils/money'
import { axisProps, ChartTooltip, COLORS } from './shared'

/** Saldo acumulado ao longo do período (inclui o saldo inicial e tudo que veio antes). */
export default function BalanceChart({ data, currency }: { data: SeriesPoint[]; currency: CurrencyCode }) {
  const hasNegative = data.some((p) => p.balance < 0)
  return (
    <div role="img" aria-label="Gráfico do saldo acumulado ao longo do período" className="h-[260px] w-full px-2 pb-3 pt-4">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 4, right: 12, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="g-balance" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={COLORS.brand} stopOpacity={0.4} />
              <stop offset="100%" stopColor={COLORS.brand} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke={COLORS.grid} vertical={false} />
          <XAxis dataKey="label" {...axisProps} minTickGap={24} />
          <YAxis {...axisProps} width={62} tickFormatter={(v: number) => formatMoneyCompact(v, currency)} />
          {hasNegative && <ReferenceLine y={0} stroke={COLORS.expense} strokeDasharray="4 4" />}
          <Tooltip cursor={{ stroke: COLORS.axis, strokeDasharray: 3 }} content={<ChartTooltip currency={currency} />} />
          <Area type="monotone" dataKey="balance" name="Saldo" stroke={COLORS.brand} strokeWidth={2} fill="url(#g-balance)" isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
