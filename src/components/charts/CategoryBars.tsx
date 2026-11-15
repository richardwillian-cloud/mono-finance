import type { CategorySlice } from '@/utils/finance'
import { formatPercent } from '@/utils/money'

/**
 * Ranking de categorias em barras horizontais, todas da mesma cor: o que importa é o tamanho
 * e o valor, não a cor. Mostra valor e percentual em texto, então funciona sem gráfico pesado.
 */
export function CategoryBars({
  slices,
  fmt,
  limit,
}: {
  slices: CategorySlice[]
  fmt: (cents: number) => string
  limit?: number
}) {
  const list = limit ? slices.slice(0, limit) : slices
  const max = list.reduce((m, s) => Math.max(m, s.total), 0)
  return (
    <ul className="space-y-4 p-5">
      {list.map((c) => (
        <li key={c.categoryId}>
          <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate">{c.name}</span>
            <span className="num shrink-0">
              <span className="font-medium">{fmt(c.total)}</span>{' '}
              <span className="text-muted">· {formatPercent(c.percent)}</span>
            </span>
          </div>
          <div
            role="progressbar"
            aria-label={`${c.name}: ${formatPercent(c.percent)} das despesas`}
            aria-valuenow={Math.round(c.percent)}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-1.5 overflow-hidden rounded-full bg-white/8"
          >
            <div className="h-full rounded-full bg-brand" style={{ width: `${max > 0 ? (c.total / max) * 100 : 0}%` }} />
          </div>
        </li>
      ))}
    </ul>
  )
}
