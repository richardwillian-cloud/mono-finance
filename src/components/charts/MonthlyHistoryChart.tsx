import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { CurrencyCode } from '@/types'
import type { SeriesPoint } from '@/utils/finance'
import { formatMoneyCompact } from '@/utils/money'
import { axisProps, ChartTooltip, COLORS } from './shared'

export default function MonthlyHistoryChart({ data, currency }: { data: SeriesPoint[]; currency: CurrencyCode }) {
  return (
    <div role="img" aria-label="Gráfico de barras com as receitas e as despesas de cada mês" className="h-[260px] w-full px-2 pb-3 pt-4">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 4, right: 12, left: 0, bottom: 0 }} barGap={2}>
          <CartesianGrid stroke={COLORS.grid} vertical={false} />
          <XAxis dataKey="label" {...axisProps} interval="preserveStartEnd" minTickGap={14} />
          <YAxis {...axisProps} width={62} tickFormatter={(v: number) => formatMoneyCompact(v, currency)} />
          <Tooltip cursor={{ fill: 'rgba(255,255,255,0.04)' }} content={<ChartTooltip currency={currency} />} />
          <Legend verticalAlign="top" align="right" iconType="square" iconSize={9} height={28} wrapperStyle={{ fontSize: 12, color: COLORS.axis }} />
          <Bar dataKey="income" name="Receitas" fill={COLORS.income} radius={[2, 2, 0, 0]} maxBarSize={16} isAnimationActive={false} />
          <Bar dataKey="expense" name="Despesas" fill={COLORS.expense} radius={[2, 2, 0, 0]} maxBarSize={16} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
