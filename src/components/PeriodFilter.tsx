import { ChevronLeft, ChevronRight } from 'lucide-react'
import { usePeriod } from '@/hooks/useFinance'
import { usePeriodStore } from '@/stores/period.store'
import { Segmented } from '@/components/ui/Display'
import { IconButton } from '@/components/ui/Button'
import { controlClass } from '@/components/ui/Field'
import { cn } from '@/utils/cn'
import { todayISO } from '@/utils/date'
import type { PeriodPreset } from '@/utils/period'

const PRESETS: ReadonlyArray<{ value: PeriodPreset; label: string }> = [
  { value: 'day', label: 'Dia' },
  { value: 'week', label: 'Semana' },
  { value: 'month', label: 'Mês' },
  { value: 'year', label: 'Ano' },
  { value: 'custom', label: 'Período' },
]

/** Filtro de período compartilhado por Dashboard, Transações, Receitas, Despesas e Relatórios. */
export function PeriodFilter({ className }: { className?: string }) {
  const period = usePeriod()
  const setPreset = usePeriodStore((s) => s.setPreset)
  const shift = usePeriodStore((s) => s.shift)
  const goToToday = usePeriodStore((s) => s.goToToday)
  const setCustom = usePeriodStore((s) => s.setCustom)

  const isCurrent =
    period.preset !== 'custom' && todayISO() >= period.range.start && todayISO() <= period.range.end

  return (
    <div className={cn('flex flex-col gap-3 lg:flex-row lg:items-center', className)}>
      <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <Segmented size="sm" label="Tipo de período" value={period.preset} onChange={setPreset} options={PRESETS} />
      </div>

      {period.preset === 'custom' ? (
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 text-sm text-muted">
            De
            <input
              type="date"
              value={period.customStart}
              max={period.customEnd}
              onChange={(e) => setCustom(e.target.value, period.customEnd)}
              className={cn(controlClass(), 'h-10 w-auto')}
            />
          </label>
          <label className="flex items-center gap-2 text-sm text-muted">
            até
            <input
              type="date"
              value={period.customEnd}
              min={period.customStart}
              onChange={(e) => setCustom(period.customStart, e.target.value)}
              className={cn(controlClass(), 'h-10 w-auto')}
            />
          </label>
        </div>
      ) : (
        <div className="flex items-center gap-1">
          <IconButton label="Período anterior" onClick={() => shift(-1)}>
            <ChevronLeft className="size-5" />
          </IconButton>
          <span aria-live="polite" className="min-w-40 text-center text-sm font-medium">
            {period.label}
          </span>
          <IconButton label="Próximo período" onClick={() => shift(1)}>
            <ChevronRight className="size-5" />
          </IconButton>
          {!isCurrent && (
            <button
              type="button"
              onClick={goToToday}
              className="ml-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-brand hover:bg-brand/10"
            >
              Hoje
            </button>
          )}
        </div>
      )}
    </div>
  )
}
