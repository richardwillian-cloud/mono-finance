import { zodResolver } from '@hookform/resolvers/zod'
import { AlertTriangle, ChevronLeft, ChevronRight, Pencil, PiggyBank, Plus, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { Button, IconButton } from '@/components/ui/Button'
import { Badge, Card, CardHeader, PageHeader, ProgressBar } from '@/components/ui/Display'
import { EmptyState } from '@/components/ui/Feedback'
import { Select } from '@/components/ui/Field'
import { Modal } from '@/components/ui/Modal'
import { MoneyInput } from '@/components/ui/MoneyInput'
import { useCurrency, useMoney } from '@/hooks/useFinance'
import { budgetSchema, type BudgetValues } from '@/schemas'
import { errorText } from '@/services/errors'
import { useDataStore } from '@/stores/data.store'
import { confirmAction, toast } from '@/stores/ui.store'
import { addMonths, formatMonthYear, startOfMonth, todayISO } from '@/utils/date'
import { buildBudgetProgress, budgetState, monthSpending, type BudgetProgress } from '@/utils/finance'
import { formatPercent } from '@/utils/money'

const FORM_ID = 'budget-form'

function BudgetForm({
  categoryId,
  initialCents,
  onSaved,
  onSavingChange,
  lockCategory,
}: {
  categoryId: string
  initialCents: number
  lockCategory: boolean
  onSaved: () => void
  onSavingChange: (v: boolean) => void
}) {
  const categories = useDataStore((s) => s.categories)
  const budgets = useDataStore((s) => s.budgets)
  const saveBudget = useDataStore((s) => s.saveBudget)
  const currency = useCurrency()
  const [selected, setSelected] = useState(categoryId)
  const [catError, setCatError] = useState<string>()

  const available = useMemo(
    () =>
      categories.filter(
        (c) => c.type === 'expense' && (c.id === categoryId || !budgets.some((b) => b.category_id === c.id)),
      ),
    [categories, budgets, categoryId],
  )

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<BudgetValues>({ resolver: zodResolver(budgetSchema), defaultValues: { limit_cents: initialCents } })

  async function onSubmit(values: BudgetValues) {
    if (!selected) {
      setCatError('Escolha uma categoria.')
      return
    }
    onSavingChange(true)
    try {
      await saveBudget(selected, values.limit_cents)
      toast.success('Orçamento salvo', 'O acompanhamento já está atualizado.')
      onSaved()
    } catch (err) {
      toast.error('Não foi possível salvar', errorText(err))
    } finally {
      onSavingChange(false)
    }
  }

  return (
    <form id={FORM_ID} onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      <Select
        label="Categoria de despesa"
        value={selected}
        disabled={lockCategory}
        error={catError}
        onChange={(e) => {
          setSelected(e.target.value)
          setCatError(undefined)
        }}
      >
        <option value="">Escolha…</option>
        {available.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </Select>
      <Controller
        control={control}
        name="limit_cents"
        render={({ field }) => (
          <MoneyInput
            label="Limite mensal"
            tooltip="O máximo que você quer gastar nesta categoria em cada mês. Só despesas concluídas contam."
            value={field.value}
            onChange={field.onChange}
            onBlur={field.onBlur}
            currency={currency}
            autoFocus
            error={errors.limit_cents?.message}
          />
        )}
      />
    </form>
  )
}

const stateBadge = {
  ok: null,
  warning: <Badge tone="warn">Perto do limite</Badge>,
  exceeded: <Badge tone="expense">Limite ultrapassado</Badge>,
} as const

function BudgetRow({
  p,
  onEdit,
  onDelete,
}: {
  p: BudgetProgress
  onEdit: () => void
  onDelete: () => void
}) {
  const money = useMoney()
  const tone = p.state === 'exceeded' ? 'expense' : p.state === 'warning' ? 'warn' : 'income'
  const pendingPercent = p.limit > 0 ? (p.pending / p.limit) * 100 : 0
  return (
    <li className="border-t border-line px-5 py-4 first:border-0">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span aria-hidden className="size-3 shrink-0 rounded-full" style={{ backgroundColor: p.category?.color ?? '#8995A8' }} />
        <p className="min-w-0 flex-1 basis-32 truncate font-medium">{p.category?.name ?? 'Categoria removida'}</p>
        {stateBadge[p.state]}
        <div className="flex">
          <IconButton label="Editar limite" onClick={onEdit}>
            <Pencil className="size-4" />
          </IconButton>
          <IconButton label="Excluir orçamento" onClick={onDelete} className="hover:text-expense">
            <Trash2 className="size-4" />
          </IconButton>
        </div>
      </div>
      <ProgressBar
        className="mt-3"
        percent={p.percent}
        pendingPercent={pendingPercent}
        tone={tone}
        label={`Uso do orçamento de ${p.category?.name ?? 'categoria'}`}
      />
      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm">
        <span className="num">
          <span className="font-medium">{money(p.spent)}</span> <span className="text-muted">de {money(p.limit)}</span>{' '}
          <span className="text-muted">({formatPercent(p.percent)})</span>
        </span>
        <span className={p.remaining < 0 ? 'num text-expense' : 'num text-muted'}>
          {p.remaining < 0 ? `Estourou em ${money(-p.remaining)}` : `Restam ${money(p.remaining)}`}
        </span>
      </div>
      {p.pending > 0 && (
        <p className="mt-1 text-xs text-muted">
          + {money(p.pending)} pendente (previsto, ainda não contado no gasto)
        </p>
      )}
    </li>
  )
}

export default function Budgets() {
  const profile = useDataStore((s) => s.profile)
  const budgets = useDataStore((s) => s.budgets)
  const categories = useDataStore((s) => s.categories)
  const transactions = useDataStore((s) => s.transactions)
  const removeBudget = useDataStore((s) => s.removeBudget)
  const saveProfile = useDataStore((s) => s.saveProfile)
  const money = useMoney()
  const currency = useCurrency()
  const alertPercent = profile?.budget_alert_percent ?? 80

  const [anchor, setAnchor] = useState(() => startOfMonth(todayISO()))
  const [formOpen, setFormOpen] = useState(false)
  const [editingCat, setEditingCat] = useState<string>('')
  const [saving, setSaving] = useState(false)
  const [generalOpen, setGeneralOpen] = useState(false)
  const [generalValue, setGeneralValue] = useState(0)
  const [generalSaving, setGeneralSaving] = useState(false)

  const progress = useMemo(
    () => buildBudgetProgress(budgets, categories, transactions, anchor, alertPercent),
    [budgets, categories, transactions, anchor, alertPercent],
  )
  const sorted = useMemo(() => [...progress].sort((a, b) => b.percent - a.percent), [progress])
  const exceeded = sorted.filter((p) => p.state === 'exceeded')
  const warning = sorted.filter((p) => p.state === 'warning')

  const totalSpent = useMemo(() => {
    let total = 0
    for (const v of monthSpending(transactions, anchor).values()) total += v.completed
    return total
  }, [transactions, anchor])
  const monthlyBudget = profile?.monthly_budget_cents ?? null
  const generalState = monthlyBudget ? budgetState(totalSpent, monthlyBudget, alertPercent) : 'ok'

  const hasExpenseCategories = categories.some((c) => c.type === 'expense')
  const allUsed = categories.filter((c) => c.type === 'expense').every((c) => budgets.some((b) => b.category_id === c.id))

  function openForm(categoryId = '') {
    setEditingCat(categoryId)
    setFormOpen(true)
  }

  async function onDelete(p: BudgetProgress) {
    const ok = await confirmAction({
      title: 'Excluir este orçamento?',
      description: `O limite de ${p.category?.name ?? 'categoria'} será removido. Suas despesas não são afetadas.`,
      confirmLabel: 'Excluir',
      danger: true,
    })
    if (!ok) return
    try {
      await removeBudget(p.budget.id)
      toast.success('Orçamento excluído')
    } catch (err) {
      toast.error('Não foi possível excluir', errorText(err))
    }
  }

  async function saveGeneral(cents: number | null) {
    setGeneralSaving(true)
    try {
      await saveProfile({ monthly_budget_cents: cents })
      toast.success(cents ? 'Meta mensal salva' : 'Meta mensal removida')
      setGeneralOpen(false)
    } catch (err) {
      toast.error('Não foi possível salvar', errorText(err))
    } finally {
      setGeneralSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Orçamentos"
        subtitle="Defina quanto pode gastar e acompanhe o uso em tempo real."
        actions={
          <Button icon={<Plus className="size-4" />} disabled={!hasExpenseCategories || allUsed} onClick={() => openForm()}>
            Novo orçamento
          </Button>
        }
      />

      <div className="flex items-center gap-1">
        <IconButton label="Mês anterior" onClick={() => setAnchor((a) => addMonths(a, -1))}>
          <ChevronLeft className="size-5" />
        </IconButton>
        <span aria-live="polite" className="min-w-44 text-center text-sm font-medium">
          {formatMonthYear(anchor)}
        </span>
        <IconButton label="Próximo mês" onClick={() => setAnchor((a) => addMonths(a, 1))}>
          <ChevronRight className="size-5" />
        </IconButton>
        {anchor !== startOfMonth(todayISO()) && (
          <button
            type="button"
            onClick={() => setAnchor(startOfMonth(todayISO()))}
            className="ml-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-brand hover:bg-brand/10"
          >
            Mês atual
          </button>
        )}
      </div>

      {(exceeded.length > 0 || warning.length > 0) && (
        <div className="space-y-3">
          {exceeded.length > 0 && (
            <div role="alert" className="flex gap-3 rounded-xl border border-expense/30 bg-expense/10 p-4 text-sm">
              <AlertTriangle className="mt-0.5 size-5 shrink-0 text-expense" />
              <p>
                <strong className="text-expense">Orçamento ultrapassado:</strong>{' '}
                {exceeded.map((p) => p.category?.name ?? 'Categoria').join(', ')}.
              </p>
            </div>
          )}
          {warning.length > 0 && (
            <div role="status" className="flex gap-3 rounded-xl border border-warn/30 bg-warn/10 p-4 text-sm">
              <AlertTriangle className="mt-0.5 size-5 shrink-0 text-warn" />
              <p>
                <strong className="text-warn">Perto do limite (acima de {alertPercent}%):</strong>{' '}
                {warning.map((p) => p.category?.name ?? 'Categoria').join(', ')}.
              </p>
            </div>
          )}
        </div>
      )}

      <Card>
        <CardHeader
          title="Meta geral de gastos do mês"
          subtitle="Um limite para todas as despesas somadas"
          action={
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setGeneralValue(monthlyBudget ?? 0)
                setGeneralOpen(true)
              }}
            >
              {monthlyBudget ? 'Alterar' : 'Definir meta'}
            </Button>
          }
        />
        <div className="p-5">
          {monthlyBudget ? (
            <>
              <ProgressBar
                percent={(totalSpent / monthlyBudget) * 100}
                tone={generalState === 'exceeded' ? 'expense' : generalState === 'warning' ? 'warn' : 'income'}
                label="Uso da meta geral de gastos"
              />
              <div className="mt-2 flex flex-wrap justify-between gap-2 text-sm">
                <span className="num">
                  <span className="font-medium">{money(totalSpent)}</span>{' '}
                  <span className="text-muted">
                    de {money(monthlyBudget)} ({formatPercent((totalSpent / monthlyBudget) * 100)})
                  </span>
                </span>
                <span className={totalSpent > monthlyBudget ? 'num text-expense' : 'num text-muted'}>
                  {totalSpent > monthlyBudget
                    ? `Estourou em ${money(totalSpent - monthlyBudget)}`
                    : `Restam ${money(monthlyBudget - totalSpent)}`}
                </span>
              </div>
            </>
          ) : (
            <p className="text-sm text-muted">Você ainda não definiu uma meta geral. Ela é opcional.</p>
          )}
        </div>
      </Card>

      <Card className="overflow-hidden">
        <CardHeader title="Limites por categoria" subtitle={`Gastos concluídos em ${formatMonthYear(anchor)}`} className="pb-3" />
        {sorted.length === 0 ? (
          <EmptyState
            icon={<PiggyBank className="size-6" />}
            title="Nenhum orçamento por categoria"
            description="Escolha uma categoria de despesa (como Alimentação) e defina um limite mensal. O app avisa quando você chegar perto."
            action={
              <Button icon={<Plus className="size-4" />} disabled={!hasExpenseCategories} onClick={() => openForm()}>
                Criar primeiro orçamento
              </Button>
            }
          />
        ) : (
          <ul>
            {sorted.map((p) => (
              <BudgetRow key={p.budget.id} p={p} onEdit={() => openForm(p.budget.category_id)} onDelete={() => void onDelete(p)} />
            ))}
          </ul>
        )}
      </Card>

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingCat ? 'Editar orçamento' : 'Novo orçamento'}
        size="sm"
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
        <BudgetForm
          key={editingCat || 'new'}
          categoryId={editingCat}
          lockCategory={Boolean(editingCat)}
          initialCents={budgets.find((b) => b.category_id === editingCat)?.limit_cents ?? 0}
          onSavingChange={setSaving}
          onSaved={() => setFormOpen(false)}
        />
      </Modal>

      <Modal
        open={generalOpen}
        onClose={() => setGeneralOpen(false)}
        title="Meta geral de gastos"
        size="sm"
        footer={
          <>
            {monthlyBudget && (
              <Button variant="danger" disabled={generalSaving} onClick={() => void saveGeneral(null)}>
                Remover meta
              </Button>
            )}
            <Button
              loading={generalSaving}
              onClick={() => {
                if (generalValue <= 0) {
                  toast.error('Informe um valor maior que zero')
                  return
                }
                void saveGeneral(generalValue)
              }}
            >
              Salvar
            </Button>
          </>
        }
      >
        <MoneyInput
          label="Quanto pretende gastar por mês, no máximo?"
          value={generalValue}
          onChange={setGeneralValue}
          currency={currency}
          autoFocus
        />
      </Modal>
    </div>
  )
}
