import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useMemo, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { Input, Select, Textarea } from '@/components/ui/Field'
import { Segmented } from '@/components/ui/Display'
import { Modal } from '@/components/ui/Modal'
import { MoneyInput } from '@/components/ui/MoneyInput'
import { PAYMENT_METHODS, PAYMENT_METHOD_LABELS } from '@/data/constants'
import { useCurrency } from '@/hooks/useFinance'
import { transactionSchema, type TransactionValues } from '@/schemas'
import { errorText } from '@/services/errors'
import { useDataStore } from '@/stores/data.store'
import { useEditorStore } from '@/stores/editor.store'
import { toast } from '@/stores/ui.store'
import type { Transaction, TransactionType } from '@/types'
import { todayISO } from '@/utils/date'

const FORM_ID = 'transaction-form'

/** Modal global para criar/editar uma movimentação. Aberto por qualquer página via useEditorStore. */
export function TransactionEditor() {
  const open = useEditorStore((s) => s.formOpen)
  const editing = useEditorStore((s) => s.editing)
  const defaultType = useEditorStore((s) => s.defaultType)
  const close = useEditorStore((s) => s.closeForm)
  const [saving, setSaving] = useState(false)

  return (
    <Modal
      open={open}
      onClose={close}
      title={editing ? 'Editar movimentação' : 'Nova movimentação'}
      description={editing ? undefined : 'Registre uma receita ou uma despesa em poucos segundos.'}
      footer={
        <>
          <Button variant="secondary" onClick={close} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" form={FORM_ID} loading={saving}>
            {editing ? 'Salvar alterações' : 'Salvar movimentação'}
          </Button>
        </>
      }
    >
      <TransactionForm
        key={editing?.id ?? `new-${defaultType}`}
        editing={editing}
        defaultType={defaultType}
        onSavingChange={setSaving}
        onDone={close}
      />
    </Modal>
  )
}

function TransactionForm({
  editing,
  defaultType,
  onSavingChange,
  onDone,
}: {
  editing: Transaction | null
  defaultType: TransactionType
  onSavingChange: (saving: boolean) => void
  onDone: () => void
}) {
  const categories = useDataStore((s) => s.categories)
  const profile = useDataStore((s) => s.profile)
  const addTransaction = useDataStore((s) => s.addTransaction)
  const editTransaction = useDataStore((s) => s.editTransaction)
  const currency = useCurrency()

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<TransactionValues>({
    resolver: zodResolver(transactionSchema),
    defaultValues: editing
      ? {
          description: editing.description,
          amount_cents: editing.amount_cents,
          type: editing.type,
          category_id: editing.category_id,
          date: editing.date,
          payment_method: editing.payment_method,
          status: editing.status,
          notes: editing.notes ?? '',
        }
      : {
          description: '',
          amount_cents: 0,
          type: defaultType,
          category_id: '',
          date: todayISO(),
          payment_method: profile?.default_payment_method ?? 'pix',
          status: 'completed',
          notes: '',
        },
  })

  const type = watch('type')
  const options = useMemo(() => categories.filter((c) => c.type === type), [categories, type])

  // ao trocar receita/despesa, a categoria escolhida deixa de valer
  useEffect(() => {
    const current = getValues('category_id')
    if (current && !options.some((c) => c.id === current)) setValue('category_id', '')
  }, [options, getValues, setValue])

  async function onSubmit(values: TransactionValues) {
    onSavingChange(true)
    const input = { ...values, notes: values.notes.trim() === '' ? null : values.notes.trim() }
    try {
      if (editing) await editTransaction(editing.id, input)
      else await addTransaction(input)
      toast.success(editing ? 'Movimentação atualizada' : 'Movimentação salva', 'Saldo e gráficos já foram atualizados.')
      onDone()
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
        name="type"
        render={({ field }) => (
          <Segmented
            label="Tipo de movimentação"
            value={field.value}
            onChange={field.onChange}
            className="w-full"
            options={[
              { value: 'expense', label: 'Despesa' },
              { value: 'income', label: 'Receita' },
            ]}
          />
        )}
      />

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
        placeholder={type === 'income' ? 'Ex.: Salário de novembro' : 'Ex.: Supermercado'}
        autoComplete="off"
        error={errors.description?.message}
        {...register('description')}
      />

      <div className="grid gap-5 sm:grid-cols-2">
        <Select
          label="Categoria"
          error={errors.category_id?.message}
          hint={
            options.length === 0
              ? undefined
              : undefined
          }
          {...register('category_id')}
        >
          <option value="">Escolha…</option>
          {options.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
        <Input label="Data" type="date" error={errors.date?.message} {...register('date')} />
      </div>

      {options.length === 0 && (
        <p className="-mt-2 text-xs text-warn">
          Você não tem categorias de {type === 'income' ? 'receita' : 'despesa'}. Crie uma em{' '}
          <Link to={type === 'income' ? '/receitas?aba=categorias' : '/despesas?aba=categorias'} onClick={onDone} className="underline">
            Categorias
          </Link>
          .
        </p>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <Select label="Forma de pagamento" error={errors.payment_method?.message} {...register('payment_method')}>
          {PAYMENT_METHODS.map((m) => (
            <option key={m} value={m}>
              {PAYMENT_METHOD_LABELS[m]}
            </option>
          ))}
        </Select>
        <Select
          label="Situação"
          tooltip="Concluída: já aconteceu e entra no cálculo do saldo. Pendente: ainda vai acontecer (ex.: uma conta a vencer) e não altera o saldo até ser concluída."
          error={errors.status?.message}
          {...register('status')}
        >
          <option value="completed">{type === 'income' ? 'Recebida (concluída)' : 'Paga (concluída)'}</option>
          <option value="pending">{type === 'income' ? 'A receber (pendente)' : 'A pagar (pendente)'}</option>
        </Select>
      </div>

      <Textarea
        label="Observações"
        optional
        placeholder="Alguma anotação sobre essa movimentação…"
        error={errors.notes?.message}
        {...register('notes')}
      />
    </form>
  )
}
