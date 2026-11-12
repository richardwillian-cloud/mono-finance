import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { CurrencyCode } from '@/types'
import type { SeriesPoint } from '@/utils/finance'
import { formatMoneyCompact } from '@/utils/money'
import { axisProps, ChartTooltip, COLORS } from './shared'

export default function IncomeExpenseChart({ data, currency }: { data: SeriesPoint[]; currency: CurrencyCode }) {
  return (
    <div role="img" aria-label="Gráfico de área com a evolução das receitas e despesas no período" className="h-[260px] w-full px-2 pb-3 pt-4">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 4, right: 12, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="g-income" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={COLORS.income} stopOpacity={0.35} />
              <stop offset="100%" stopColor={COLORS.income} stopOpacity={0} />
            </linearGradient>
            <linearGradient id="g-expense" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={COLORS.expense} stopOpacity={0.3} />
              <stop offset="100%" stopColor={COLORS.expense} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke={COLORS.grid} vertical={false} />
          <XAxis dataKey="label" {...axisProps} minTickGap={24} />
          <YAxis {...axisProps} width={62} tickFormatter={(v: number) => formatMoneyCompact(v, currency)} />
          <Tooltip cursor={{ stroke: COLORS.axis, strokeDasharray: 3 }} content={<ChartTooltip currency={currency} />} />
          <Area type="monotone" dataKey="income" name="Receitas" stroke={COLORS.income} strokeWidth={2} fill="url(#g-income)" isAnimationActive={false} />
          <Area type="monotone" dataKey="expense" name="Despesas" stroke={COLORS.expense} strokeWidth={2} fill="url(#g-expense)" isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
