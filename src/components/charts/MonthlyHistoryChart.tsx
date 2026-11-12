import { Bar, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { CurrencyCode } from '@/types'
import type { SeriesPoint } from '@/utils/finance'
import { formatMoneyCompact } from '@/utils/money'
import { axisProps, ChartTooltip, COLORS } from './shared'

export default function MonthlyHistoryChart({ data, currency }: { data: SeriesPoint[]; currency: CurrencyCode }) {
  return (
    <div role="img" aria-label="Gráfico de barras com receitas, despesas e resultado líquido por mês" className="h-[260px] w-full px-2 pb-3 pt-4">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 4, right: 12, left: 0, bottom: 0 }} barGap={2}>
          <CartesianGrid stroke={COLORS.grid} vertical={false} />
          <XAxis dataKey="label" {...axisProps} interval="preserveStartEnd" minTickGap={14} />
          <YAxis {...axisProps} width={62} tickFormatter={(v: number) => formatMoneyCompact(v, currency)} />
          <Tooltip cursor={{ fill: 'rgba(255,255,255,0.04)' }} content={<ChartTooltip currency={currency} />} />
          <Bar dataKey="income" name="Receitas" fill={COLORS.income} radius={[4, 4, 0, 0]} maxBarSize={18} isAnimationActive={false} />
          <Bar dataKey="expense" name="Despesas" fill={COLORS.expense} radius={[4, 4, 0, 0]} maxBarSize={18} isAnimationActive={false} />
          <Line type="monotone" dataKey="net" name="Resultado" stroke={COLORS.brand} strokeWidth={2} dot={{ r: 3, fill: COLORS.brand, strokeWidth: 0 }} isAnimationActive={false} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}
