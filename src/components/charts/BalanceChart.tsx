import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { CurrencyCode } from '@/types'
import type { SeriesPoint } from '@/utils/finance'
import { formatMoneyCompact } from '@/utils/money'
import { axisProps, ChartTooltip, COLORS } from './shared'

/** Saldo acumulado ao longo do período (inclui o saldo inicial e tudo que veio antes). */
export default function BalanceChart({ data, currency }: { data: SeriesPoint[]; currency: CurrencyCode }) {
  const hasNegative = data.some((p) => p.balance < 0)
  return (
    <div role="img" aria-label="Gráfico de linha com o saldo ao fim de cada dia do período" className="h-[260px] w-full px-2 pb-3 pt-4">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 4, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid stroke={COLORS.grid} vertical={false} />
          <XAxis dataKey="label" {...axisProps} minTickGap={24} />
          <YAxis {...axisProps} width={62} tickFormatter={(v: number) => formatMoneyCompact(v, currency)} />
          {hasNegative && <ReferenceLine y={0} stroke={COLORS.expense} strokeDasharray="4 4" />}
          <Tooltip cursor={{ stroke: COLORS.axis, strokeDasharray: 3 }} content={<ChartTooltip currency={currency} />} />
          <Line type="stepAfter" dataKey="balance" name="Saldo" stroke={COLORS.brand} strokeWidth={2} dot={false} activeDot={{ r: 4 }} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
