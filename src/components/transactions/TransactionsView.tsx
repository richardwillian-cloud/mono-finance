import { Plus, Search, SearchX, Wallet, X } from 'lucide-react'
import { useDeferredValue, useEffect, useMemo, useState } from 'react'
import { PeriodFilter } from '@/components/PeriodFilter'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Display'
import { EmptyState } from '@/components/ui/Feedback'
import { controlClass, Select } from '@/components/ui/Field'
import { Segmented } from '@/components/ui/Display'
import { useMoney, usePeriod } from '@/hooks/useFinance'
import { useDataStore } from '@/stores/data.store'
import { useEditorStore } from '@/stores/editor.store'
import type { TransactionStatus, TransactionType } from '@/types'
import { cn } from '@/utils/cn'
import { inRange, normalizeText, sortTransactions, type SortKey } from '@/utils/finance'
import { TransactionList } from './TransactionList'

const PAGE_SIZE = 25

interface Filters {
  search: string
  type: TransactionType | 'all'
  categoryId: string
  status: TransactionStatus | 'all'
  sort: SortKey
}

const INITIAL: Filters = { search: '', type: 'all', categoryId: '', status: 'all', sort: 'date-desc' }

/**
 * Lista completa de movimentações com busca, filtros e ordenação.
 * `fixedType` trava o tipo (usado nas páginas de Receitas e Despesas).
 */
export function TransactionsView({ fixedType }: { fixedType?: TransactionType }) {
  const transactions = useDataStore((s) => s.transactions)
  const categories = useDataStore((s) => s.categories)
  const openNew = useEditorStore((s) => s.openNew)
  const period = usePeriod()
  const money = useMoney()

  const [filters, setFilters] = useState<Filters>({ ...INITIAL, type: fixedType ?? 'all' })
  const [visible, setVisible] = useState(PAGE_SIZE)
  const deferredSearch = useDeferredValue(filters.search)

  const effectiveType = fixedType ?? filters.type
  const categoriesById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories])
  const categoryOptions = useMemo(
    () => categories.filter((c) => effectiveType === 'all' || c.type === effectiveType),
    [categories, effectiveType],
  )

  // volta para a primeira "página" sempre que algum filtro muda
  useEffect(() => setVisible(PAGE_SIZE), [filters, deferredSearch, period.range.start, period.range.end])

  const filtered = useMemo(() => {
    const q = normalizeText(deferredSearch)
    const list = transactions.filter((t) => {
      if (!inRange(t.date, period.range)) return false
      if (effectiveType !== 'all' && t.type !== effectiveType) return false
      if (filters.categoryId && t.category_id !== filters.categoryId) return false
      if (filters.status !== 'all' && t.status !== filters.status) return false
      if (q) {
        const haystack = normalizeText(
          `${t.description} ${t.notes ?? ''} ${categoriesById.get(t.category_id)?.name ?? ''}`,
        )
        if (!haystack.includes(q)) return false
      }
      return true
    })
    return sortTransactions(list, filters.sort)
  }, [transactions, period.range, effectiveType, filters.categoryId, filters.status, filters.sort, deferredSearch, categoriesById])

  const totals = useMemo(() => {
    let income = 0
    let expense = 0
    for (const t of filtered) {
      if (t.status !== 'completed') continue
      if (t.type === 'income') income += t.amount_cents
      else expense += t.amount_cents
    }
    return { income, expense }
  }, [filtered])

  const set = <K extends keyof Filters>(key: K, value: Filters[K]) => setFilters((f) => ({ ...f, [key]: value }))
  const hasFilters =
    filters.search !== '' || filters.categoryId !== '' || filters.status !== 'all' || (!fixedType && filters.type !== 'all')

  const shown = filtered.slice(0, visible)

  return (
    <div className="space-y-4">
      <PeriodFilter />

      <Card className="p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-12">
          <div className="relative sm:col-span-2 lg:col-span-4">
            <Search aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              aria-label="Pesquisar movimentações"
              placeholder="Pesquisar por descrição, categoria…"
              value={filters.search}
              onChange={(e) => set('search', e.target.value)}
              className={cn(controlClass(), 'pl-10')}
            />
          </div>

          {!fixedType && (
            <div className="lg:col-span-3">
              <Segmented
                size="sm"
                label="Filtrar por tipo"
                className="w-full"
                value={filters.type}
                onChange={(v) => setFilters((f) => ({ ...f, type: v, categoryId: '' }))}
                options={[
                  { value: 'all', label: 'Todas' },
                  { value: 'income', label: 'Receitas' },
                  { value: 'expense', label: 'Despesas' },
                ]}
              />
            </div>
          )}

          <Select
            aria-label="Filtrar por categoria"
            wrapperClassName="lg:col-span-2"
            value={filters.categoryId}
            onChange={(e) => set('categoryId', e.target.value)}
          >
            <option value="">Todas as categorias</option>
            {categoryOptions.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>

          <Select
            aria-label="Filtrar por situação"
            wrapperClassName="lg:col-span-1"
            value={filters.status}
            onChange={(e) => set('status', e.target.value as Filters['status'])}
          >
            <option value="all">Todas</option>
            <option value="completed">Concluídas</option>
            <option value="pending">Pendentes</option>
          </Select>

          <Select
            aria-label="Ordenar por"
            wrapperClassName={cn(fixedType ? 'lg:col-span-3' : 'lg:col-span-2')}
            value={filters.sort}
            onChange={(e) => set('sort', e.target.value as SortKey)}
          >
            <option value="date-desc">Mais recentes</option>
            <option value="date-asc">Mais antigas</option>
            <option value="amount-desc">Maior valor</option>
            <option value="amount-asc">Menor valor</option>
          </Select>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
          <p aria-live="polite">
            {filtered.length === 1 ? '1 movimentação' : `${filtered.length} movimentações`} em {period.label}
            {effectiveType !== 'expense' && totals.income > 0 && (
              <>
                {' · '}
                <span className="num text-income">+ {money(totals.income)}</span>
              </>
            )}
            {effectiveType !== 'income' && totals.expense > 0 && (
              <>
                {' · '}
                <span className="num text-expense">− {money(totals.expense)}</span>
              </>
            )}
          </p>
          {hasFilters && (
            <button
              type="button"
              onClick={() => setFilters({ ...INITIAL, type: fixedType ?? 'all' })}
              className="inline-flex items-center gap-1 text-brand hover:underline"
            >
              <X className="size-3.5" /> Limpar filtros
            </button>
          )}
        </div>
      </Card>

      <Card className="overflow-hidden">
        {filtered.length === 0 ? (
          transactions.length === 0 ? (
            <EmptyState
              icon={<Wallet className="size-6" />}
              title="Nenhuma movimentação ainda"
              description="Registre sua primeira receita ou despesa e ela aparece aqui, já refletida no saldo e nos gráficos."
              action={
                <Button icon={<Plus className="size-4" />} onClick={() => openNew(fixedType)}>
                  {fixedType === 'income' ? 'Adicionar receita' : fixedType === 'expense' ? 'Adicionar despesa' : 'Adicionar movimentação'}
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon={<SearchX className="size-6" />}
              title="Nada encontrado neste período"
              description={
                hasFilters
                  ? 'Nenhuma movimentação combina com os filtros escolhidos. Tente limpar os filtros.'
                  : 'Não há movimentações neste período. Use as setas para navegar ou cadastre uma nova.'
              }
              action={
                <Button icon={<Plus className="size-4" />} onClick={() => openNew(fixedType)}>
                  Nova movimentação
                </Button>
              }
            />
          )
        ) : (
          <>
            <TransactionList transactions={shown} categoriesById={categoriesById} />
            {filtered.length > shown.length && (
              <div className="border-t border-line p-4 text-center">
                <Button variant="secondary" onClick={() => setVisible((v) => v + PAGE_SIZE)}>
                  Mostrar mais ({filtered.length - shown.length} restantes)
                </Button>
              </div>
            )}
          </>
        )}
      </Card>
    </div>
  )
}
