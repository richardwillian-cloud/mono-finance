import { CheckCircle2, Pencil, Repeat, Trash2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { Badge, CategoryDot } from '@/components/ui/Display'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { PAYMENT_METHOD_LABELS, STATUS_LABELS, TYPE_LABELS } from '@/data/constants'
import { useMoney } from '@/hooks/useFinance'
import { useTransactionActions } from '@/hooks/useTransactionActions'
import { useDataStore } from '@/stores/data.store'
import { useEditorStore } from '@/stores/editor.store'
import { formatDateBR, formatWeekday } from '@/utils/date'

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-6 border-b border-line py-3 last:border-0">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="text-right text-sm font-medium">{children}</dd>
    </div>
  )
}

export function TransactionDetail() {
  const detail = useEditorStore((s) => s.detail)
  const close = useEditorStore((s) => s.closeDetail)
  const openEdit = useEditorStore((s) => s.openEdit)
  const categories = useDataStore((s) => s.categories)
  // sempre mostra a versão mais recente (ex.: depois de "marcar como concluída")
  const live = useDataStore((s) => (detail ? s.transactions.find((t) => t.id === detail.id) : undefined))
  const money = useMoney()
  const { remove, complete } = useTransactionActions()

  const t = live ?? detail
  const category = t ? categories.find((c) => c.id === t.category_id) : undefined

  return (
    <Modal
      open={detail !== null && Boolean(t)}
      onClose={close}
      title="Detalhes da movimentação"
      size="sm"
      footer={
        t && (
          <>
            <Button
              variant="danger"
              icon={<Trash2 className="size-4" />}
              onClick={async () => {
                if (await remove(t)) close()
              }}
            >
              Excluir
            </Button>
            {t.status === 'pending' && (
              <Button variant="secondary" icon={<CheckCircle2 className="size-4" />} onClick={() => void complete(t)}>
                Marcar como concluída
              </Button>
            )}
            <Button icon={<Pencil className="size-4" />} onClick={() => openEdit(t)}>
              Editar
            </Button>
          </>
        )
      }
    >
      {t && (
        <div>
          <div className="mb-4 text-center">
            <p className="text-sm text-muted">{t.description}</p>
            <p className={`num mt-1 text-3xl font-semibold ${t.type === 'income' ? 'text-income' : 'text-expense'}`}>
              {t.type === 'income' ? '+' : '−'} {money(t.amount_cents)}
            </p>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              <Badge tone={t.type === 'income' ? 'income' : 'expense'}>{TYPE_LABELS[t.type]}</Badge>
              <Badge tone={t.status === 'completed' ? 'neutral' : 'warn'}>{STATUS_LABELS[t.status]}</Badge>
              {t.recurring_id && (
                <Badge tone="brand">
                  <Repeat className="size-3" /> Recorrente
                </Badge>
              )}
            </div>
          </div>
          <dl>
            <Row label="Categoria">
              <span className="inline-flex items-center gap-2">
                {category && <CategoryDot color={category.color} />}
                {category?.name ?? 'Sem categoria'}
              </span>
            </Row>
            <Row label="Data">
              {formatDateBR(t.date)} <span className="font-normal text-muted">({formatWeekday(t.date)})</span>
            </Row>
            <Row label="Forma de pagamento">{PAYMENT_METHOD_LABELS[t.payment_method]}</Row>
            {t.notes && (
              <Row label="Observações">
                <span className="whitespace-pre-wrap break-words font-normal">{t.notes}</span>
              </Row>
            )}
          </dl>
        </div>
      )}
    </Modal>
  )
}
