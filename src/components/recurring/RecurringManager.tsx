import { zodResolver } from '@hookform/resolvers/zod'
import { Pencil, Plus, Repeat, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { Button, IconButton } from '@/components/ui/Button'
import { Badge, Card, Switch } from '@/components/ui/Display'
import { EmptyState } from '@/components/ui/Feedback'
import { Input, Select, Textarea } from '@/components/ui/Field'
import { Modal } from '@/components/ui/Modal'
import { MoneyInput } from '@/components/ui/MoneyInput'
import {
  FREQUENCIES,
  FREQUENCY_LABELS,
  PAYMENT_METHODS,
  PAYMENT_METHOD_LABELS,
} from '@/data/constants'
import { useCurrency, useMoney } from '@/hooks/useFinance'
import { recurringSchema, type RecurringValues } from '@/schemas'
import { errorText } from '@/services/errors'
import { useDataStore } from '@/stores/data.store'
import { confirmAction, toast } from '@/stores/ui.store'
import type { RecurringRule, TransactionType } from '@/types'
import { formatDateBR, todayISO } from '@/utils/date'
import { nextOccurrence } from '@/utils/recurrence'

const FORM_ID = 'recurring-form'

function RecurringForm({
  type,
  editing,
  onSaved,
  onSavingChange,
}: {
  type: TransactionType
  editing: RecurringRule | null
  onSaved: () => void
  onSavingChange: (v: boolean) => void
}) {
  const categories = useDataStore((s) => s.categories)
  const profile = useDataStore((s) => s.profile)
  const addRecurring = useDataStore((s) => s.addRecurring)
  const editRecurring = useDataStore((s) => s.editRecurring)
  const currency = useCurrency()
  const options = useMemo(() => categories.filter((c) => c.type === type), [categories, type])

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<RecurringValues>({
    resolver: zodResolver(recurringSchema),
    defaultValues: editing
      ? {
          description: editing.description,
          amount_cents: editing.amount_cents,
          type: editing.type,
          category_id: editing.category_id,
          payment_method: editing.payment_method,
          status: editing.status,
          frequency: editing.frequency,
          start_date: editing.start_date,
          end_date: editing.end_date ?? '',
          active: editing.active,
          notes: editing.notes ?? '',
        }
      : {
          description: '',
          amount_cents: 0,
          type,
          category_id: '',
          payment_method: profile?.default_payment_method ?? 'pix',
          status: 'completed',
          frequency: 'monthly',
          start_date: todayISO(),
          end_date: '',
          active: true,
          notes: '',
        },
  })

  async function onSubmit(values: RecurringValues) {
    onSavingChange(true)
    const input = {
      ...values,
      type,
      end_date: values.end_date === '' ? null : values.end_date,
      notes: values.notes.trim() === '' ? null : values.notes.trim(),
    }
    try {
      if (editing) await editRecurring(editing.id, input)
      else await addRecurring(input)
      toast.success(editing ? 'Recorrência atualizada' : 'Recorrência criada', 'Os lançamentos vencidos são gerados automaticamente, sem duplicar.')
      onSaved()
    } catch (err) {
      toast.error('Não foi possível salvar', errorText(err))
    } finally {
      onSavingChange(false)
    }
  }

  return (
    <form id={FORM_ID} onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      <Controller
        control={control}
        name="amount_cents"
        render={({ field }) => (
          <MoneyInput
            label="Valor"
            value={field.value}
            onChange={field.onChange}
            onBlur={field.onBlur}
            currency={currency}
            autoFocus={!editing}
            error={errors.amount_cents?.message}
          />
        )}
      />
      <Input
        label="Descrição"
        placeholder={type === 'income' ? 'Ex.: Salário' : 'Ex.: Aluguel'}
        autoComplete="off"
        error={errors.description?.message}
        {...register('description')}
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <Select label="Categoria" error={errors.category_id?.message} {...register('category_id')}>
          <option value="">Escolha…</option>
          {options.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
        <Select
          label="Repete"
          tooltip="Com que frequência esse lançamento acontece. Meses mais curtos usam o último dia (ex.: dia 31 vira 28/02)."
          error={errors.frequency?.message}
          {...register('frequency')}
        >
          {FREQUENCIES.map((f) => (
            <option key={f} value={f}>
              {FREQUENCY_LABELS[f]}
            </option>
          ))}
        </Select>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Input
          label="Primeira data"
          type="date"
          tooltip="Data da primeira ocorrência. Se estiver no passado, os lançamentos que já venceram serão criados agora."
          error={errors.start_date?.message}
          {...register('start_date')}
        />
        <Input
          label="Termina em"
          type="date"
          optional
          hint="Deixe vazio para repetir sem data para acabar."
          error={errors.end_date?.message}
          {...register('end_date')}
        />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Select label="Forma de pagamento" error={errors.payment_method?.message} {...register('payment_method')}>
          {PAYMENT_METHODS.map((m) => (
            <option key={m} value={m}>
              {PAYMENT_METHOD_LABELS[m]}
            </option>
          ))}
        </Select>
        <Select
          label="Cada lançamento nasce como"
          tooltip="Pendente: você precisa marcar como concluído quando acontecer (não altera o saldo antes disso)."
          error={errors.status?.message}
          {...register('status')}
        >
          <option value="completed">Concluído</option>
          <option value="pending">Pendente</option>
        </Select>
      </div>
      <Textarea label="Observações" optional error={errors.notes?.message} {...register('notes')} />
      <Controller
        control={control}
        name="active"
        render={({ field }) => (
          <div className="flex items-center justify-between rounded-lg border border-line-strong p-3.5">
            <div>
              <p className="text-sm font-medium">Recorrência ativa</p>
              <p className="text-xs text-muted">Desative para pausar sem apagar.</p>
            </div>
            <Switch checked={field.value} onChange={field.onChange} label="Recorrência ativa" />
          </div>
        )}
      />
    </form>
  )
}

export function RecurringManager({ type }: { type: TransactionType }) {
  const recurring = useDataStore((s) => s.recurring)
  const categories = useDataStore((s) => s.categories)
  const editRecurring = useDataStore((s) => s.editRecurring)
  const removeRecurring = useDataStore((s) => s.removeRecurring)
  const money = useMoney()
  const today = todayISO()

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<RecurringRule | null>(null)
  const [saving, setSaving] = useState(false)

  const list = useMemo(() => recurring.filter((r) => r.type === type), [recurring, type])
  const byId = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories])

  async function toggle(r: RecurringRule, active: boolean) {
    try {
      await editRecurring(r.id, {
        description: r.description,
        amount_cents: r.amount_cents,
        type: r.type,
        category_id: r.category_id,
        payment_method: r.payment_method,
        status: r.status,
        frequency: r.frequency,
        start_date: r.start_date,
        end_date: r.end_date,
        active,
        notes: r.notes,
      })
      toast.success(active ? 'Recorrência ativada' : 'Recorrência pausada')
    } catch (err) {
      toast.error('Não foi possível atualizar', errorText(err))
    }
  }

  async function remove(r: RecurringRule) {
    const ok = await confirmAction({
      title: 'Excluir esta recorrência?',
      description: `"${r.description}" deixará de gerar novos lançamentos. Os lançamentos que já foram criados continuam no seu histórico.`,
      confirmLabel: 'Excluir',
      danger: true,
    })
    if (!ok) return
    try {
      await removeRecurring(r.id)
      toast.success('Recorrência excluída')
    } catch (err) {
      toast.error('Não foi possível excluir', errorText(err))
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-xl text-sm text-muted">
          Cadastre {type === 'income' ? 'receitas' : 'despesas'} que se repetem (como aluguel ou salário). O app cria os
          lançamentos na data certa e nunca duplica.
        </p>
        <Button
          icon={<Plus className="size-4" />}
          onClick={() => {
            setEditing(null)
            setFormOpen(true)
          }}
        >
          Nova recorrência
        </Button>
      </div>

      <Card className="overflow-hidden">
        {list.length === 0 ? (
          <EmptyState
            icon={<Repeat className="size-6" />}
            title="Nenhuma recorrência ainda"
            description="Cadastre algo que se repete todo mês, semana ou ano para não precisar lançar à mão."
          />
        ) : (
          <ul>
            {list.map((r) => {
              const next = r.active ? nextOccurrence(r, today) : null
              const cat = byId.get(r.category_id)
              return (
                <li key={r.id} className="flex flex-wrap items-center gap-3 border-t border-line px-5 py-4 first:border-0">
                  <div className="min-w-0 flex-1 basis-56">
                    <p className="flex items-center gap-2 font-medium">
                      <span className="truncate">{r.description}</span>
                      {!r.active && <Badge>Pausada</Badge>}
                    </p>
                    <p className="mt-0.5 text-xs text-muted">
                      {FREQUENCY_LABELS[r.frequency]} · {cat?.name ?? '—'} ·{' '}
                      {r.active
                        ? next
                          ? `Próximo: ${formatDateBR(next)}`
                          : 'Encerrada'
                        : 'Sem novos lançamentos'}
                      {r.end_date && ` · Até ${formatDateBR(r.end_date)}`}
                    </p>
                  </div>
                  <span className={`num font-semibold ${r.type === 'income' ? 'text-income' : 'text-expense'}`}>
                    {money(r.amount_cents)}
                  </span>
                  <Switch checked={r.active} onChange={(v) => void toggle(r, v)} label={`Ativar ${r.description}`} />
                  <div className="flex">
                    <IconButton
                      label="Editar"
                      onClick={() => {
                        setEditing(r)
                        setFormOpen(true)
                      }}
                    >
                      <Pencil className="size-4" />
                    </IconButton>
                    <IconButton label="Excluir" onClick={() => void remove(r)} className="hover:text-expense">
                      <Trash2 className="size-4" />
                    </IconButton>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </Card>

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Editar recorrência' : `Nova ${type === 'income' ? 'receita' : 'despesa'} recorrente`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setFormOpen(false)} disabled={saving}>
              Cancelar
            </Button>
            <Button type="submit" form={FORM_ID} loading={saving}>
              Salvar
            </Button>
          </>
        }
      >
        <RecurringForm
          key={editing?.id ?? 'new'}
          type={type}
          editing={editing}
          onSavingChange={setSaving}
          onSaved={() => setFormOpen(false)}
        />
      </Modal>
    </div>
  )
}
