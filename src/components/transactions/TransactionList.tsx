import { CheckCircle2, Pencil, Repeat, Trash2 } from 'lucide-react'
import { memo } from 'react'
import { Badge, CategoryDot } from '@/components/ui/Display'
import { IconButton } from '@/components/ui/Button'
import { PAYMENT_METHOD_LABELS } from '@/data/constants'
import { useMoney } from '@/hooks/useFinance'
import { useTransactionActions } from '@/hooks/useTransactionActions'
import { useEditorStore } from '@/stores/editor.store'
import type { Category, Transaction } from '@/types'
import { cn } from '@/utils/cn'
import { formatDateBR } from '@/utils/date'

interface ListProps {
  transactions: readonly Transaction[]
  categoriesById: ReadonlyMap<string, Category>
}

function Amount({ t }: { t: Transaction }) {
  const money = useMoney()
  return (
    <span
      className={cn(
        'num whitespace-nowrap font-semibold',
        t.type === 'income' ? 'text-income' : 'text-expense',
        t.status === 'pending' && 'opacity-60',
      )}
    >
      {t.type === 'income' ? '+' : '−'} {money(t.amount_cents)}
    </span>
  )
}

function RowActions({ t }: { t: Transaction }) {
  const openEdit = useEditorStore((s) => s.openEdit)
  const { remove, complete } = useTransactionActions()
  return (
    <div className="flex items-center justify-end gap-0.5" onClick={(e) => e.stopPropagation()}>
      {t.status === 'pending' && (
        <IconButton label="Marcar como concluída" onClick={() => void complete(t)} className="text-income hover:text-income">
          <CheckCircle2 className="size-[1.1rem]" />
        </IconButton>
      )}
      <IconButton label="Editar" onClick={() => openEdit(t)}>
        <Pencil className="size-4" />
      </IconButton>
      <IconButton label="Excluir" onClick={() => void remove(t)} className="hover:text-expense">
        <Trash2 className="size-4" />
      </IconButton>
    </div>
  )
}

const Row = memo(function Row({ t, category }: { t: Transaction; category?: Category }) {
  const openDetail = useEditorStore((s) => s.openDetail)
  return (
    <tr
      onClick={() => openDetail(t)}
      className="group cursor-pointer border-t border-line transition hover:bg-white/[0.035]"
    >
      <td className="max-w-[22rem] py-3 pl-5 pr-3">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            openDetail(t)
          }}
          className="flex max-w-full items-center gap-2 text-left font-medium"
        >
          <span className="truncate">{t.description}</span>
          {t.recurring_id && <Repeat aria-label="Recorrente" className="size-3.5 shrink-0 text-brand" />}
        </button>
      </td>
      <td className="px-3 py-3 text-sm text-muted">
        <span className="inline-flex items-center gap-2">
          {category && <CategoryDot color={category.color} />}
          {category?.name ?? '—'}
        </span>
      </td>
      <td className="num whitespace-nowrap px-3 py-3 text-sm text-muted">{formatDateBR(t.date)}</td>
      <td className="whitespace-nowrap px-3 py-3 text-sm text-muted">{PAYMENT_METHOD_LABELS[t.payment_method]}</td>
      <td className="px-3 py-3">
        {t.status === 'pending' ? <Badge tone="warn">Pendente</Badge> : <Badge>Concluída</Badge>}
      </td>
      <td className="px-3 py-3 text-right">
        <Amount t={t} />
      </td>
      <td className="py-3 pl-1 pr-3">
        <RowActions t={t} />
      </td>
    </tr>
  )
})

const Card = memo(function Card({ t, category }: { t: Transaction; category?: Category }) {
  const openDetail = useEditorStore((s) => s.openDetail)
  return (
    <li className="border-t border-line first:border-0">
      <div
        role="button"
        tabIndex={0}
        onClick={() => openDetail(t)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            openDetail(t)
          }
        }}
        className="flex w-full items-start gap-3 px-4 py-3.5 text-left transition active:bg-white/5"
      >
        <span
          aria-hidden
          className="mt-1.5 size-2.5 shrink-0 rounded-full"
          style={{ backgroundColor: category?.color ?? '#8995A8' }}
        />
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 font-medium">
            <span className="truncate">{t.description}</span>
            {t.recurring_id && <Repeat aria-label="Recorrente" className="size-3.5 shrink-0 text-brand" />}
          </p>
          <p className="mt-0.5 truncate text-xs text-muted">
            {category?.name ?? '—'} · {formatDateBR(t.date)} · {PAYMENT_METHOD_LABELS[t.payment_method]}
          </p>
          {t.status === 'pending' && (
            <Badge tone="warn" className="mt-1.5">
              Pendente
            </Badge>
          )}
        </div>
        <div className="flex flex-col items-end gap-1">
          <Amount t={t} />
          <RowActions t={t} />
        </div>
      </div>
    </li>
  )
})

/** Tabela no computador, lista de cartões no celular. */
export function TransactionList({ transactions, categoriesById }: ListProps) {
  return (
    <>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[56rem] border-collapse text-left">
          <thead>
            <tr className="text-xs uppercase tracking-wider text-muted">
              <th className="py-3 pl-5 pr-3 font-medium">Descrição</th>
              <th className="px-3 py-3 font-medium">Categoria</th>
              <th className="px-3 py-3 font-medium">Data</th>
              <th className="px-3 py-3 font-medium">Pagamento</th>
              <th className="px-3 py-3 font-medium">Situação</th>
              <th className="px-3 py-3 text-right font-medium">Valor</th>
              <th className="w-28 py-3 pl-1 pr-3">
                <span className="sr-only">Ações</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {transactions.map((t) => (
              <Row key={t.id} t={t} category={categoriesById.get(t.category_id)} />
            ))}
          </tbody>
        </table>
      </div>
      <ul className="md:hidden">
        {transactions.map((t) => (
          <Card key={t.id} t={t} category={categoriesById.get(t.category_id)} />
        ))}
      </ul>
    </>
  )
}

/** Versão enxuta para o dashboard (sem ações). */
export function CompactTransactionList({ transactions, categoriesById }: ListProps) {
  const openDetail = useEditorStore((s) => s.openDetail)
  return (
    <ul>
      {transactions.map((t) => {
        const category = categoriesById.get(t.category_id)
        return (
          <li key={t.id} className="border-t border-line first:border-0">
            <button
              type="button"
              onClick={() => openDetail(t)}
              className="flex w-full items-center gap-3 px-5 py-3 text-left transition hover:bg-white/[0.035]"
            >
              <span
                aria-hidden
                className="grid size-9 shrink-0 place-items-center rounded-xl"
                style={{ backgroundColor: `${category?.color ?? '#8995A8'}22` }}
              >
                <span className="size-2.5 rounded-full" style={{ backgroundColor: category?.color ?? '#8995A8' }} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{t.description}</span>
                <span className="block truncate text-xs text-muted">
                  {category?.name ?? '—'} · {formatDateBR(t.date)}
                  {t.status === 'pending' && ' · Pendente'}
                </span>
              </span>
              <Amount t={t} />
            </button>
          </li>
        )
      })}
    </ul>
  )
}
