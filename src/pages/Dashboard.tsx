import { ArrowLeftRight, Plus } from 'lucide-react'
import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { PeriodFilter } from '@/components/PeriodFilter'
import { CategoryBars } from '@/components/charts/CategoryBars'
import { BalanceChart, ChartFrame, IncomeExpenseChart, MonthlyHistoryChart } from '@/components/charts/ChartFrame'
import { Delta, StatCard } from '@/components/dashboard/StatCard'
import { CompactTransactionList } from '@/components/transactions/TransactionList'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader, PageHeader, ProgressBar } from '@/components/ui/Display'
import { EmptyState } from '@/components/ui/Feedback'
import { Hint } from '@/components/ui/Field'
import { useCurrency, useFinance, useMoney } from '@/hooks/useFinance'
import { useDataStore } from '@/stores/data.store'
import { useEditorStore } from '@/stores/editor.store'
import { cn } from '@/utils/cn'
import { daysInclusive, todayISO } from '@/utils/date'
import { budgetState, monthSpending, savingsRate } from '@/utils/finance'
import { formatPercent } from '@/utils/money'

function WelcomePanel() {
  const openNew = useEditorStore((s) => s.openNew)
  return (
    <Card className="p-6">
      <h2 className="text-lg font-semibold">Sua conta está vazia</h2>
      <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted">
        Registre sua primeira movimentação. Tudo o que aparece neste painel é calculado a partir do que você
        cadastrar; não há dados de exemplo.
      </p>
      <div className="mt-5 flex flex-wrap gap-3">
        <Button onClick={() => openNew('income')}>Registrar receita</Button>
        <Button variant="secondary" onClick={() => openNew('expense')}>
          Registrar despesa
        </Button>
        <Link to="/orcamentos">
          <Button variant="ghost">Definir orçamento</Button>
        </Link>
      </div>
    </Card>
  )
}

export default function Dashboard() {
  const f = useFinance()
  const money = useMoney()
  const currency = useCurrency()
  const profile = useDataStore((s) => s.profile)
  const transactions = useDataStore((s) => s.transactions)
  const categories = useDataStore((s) => s.categories)
  const openNew = useEditorStore((s) => s.openNew)

  const categoriesById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories])
  const recent = useMemo(() => transactions.slice(0, 6), [transactions])
  const today = todayISO()

  const { totals, previousTotals } = f
  const rate = savingsRate(totals)
  const unit = f.granularity === 'day' ? 'dia' : 'mês'

  // média diária considera só os dias já transcorridos do período
  const elapsedEnd = f.range.end < today ? f.range.end : today
  const elapsedDays = f.range.start > today ? 0 : daysInclusive(f.range.start, elapsedEnd)
  const dailyAverage = elapsedDays > 0 ? Math.round(totals.expense / elapsedDays) : 0

  // meta geral de gastos do mês corrente
  const monthlyBudget = profile?.monthly_budget_cents ?? null
  const alertPercent = profile?.budget_alert_percent ?? 80
  const monthSpent = useMemo(() => {
    let total = 0
    for (const v of monthSpending(transactions, today).values()) total += v.completed
    return total
  }, [transactions, today])
  const goalState = monthlyBudget ? budgetState(monthSpent, monthlyBudget, alertPercent) : 'ok'

  const hasPeriodData = f.series.some((p) => p.income > 0 || p.expense > 0)
  const hasHistory = f.history.some((p) => p.income > 0 || p.expense > 0)

  const indicators: Array<{ label: string; value: string; hint?: string; tone?: string }> = [
    {
      label: 'Taxa de poupança',
      value: rate === null ? '—' : formatPercent(rate),
      hint: 'Quanto da sua receita sobrou no período (resultado líquido ÷ receitas).',
      tone: rate === null ? undefined : rate >= 0 ? 'text-income' : 'text-expense',
    },
    {
      label: 'Gasto médio por dia',
      value: elapsedDays > 0 ? money(dailyAverage) : '—',
      hint: 'Despesas concluídas divididas pelos dias já transcorridos do período.',
    },
    { label: 'Maior despesa', value: totals.largestExpense > 0 ? money(totals.largestExpense) : '—' },
    { label: 'Movimentações', value: String(totals.count), hint: 'Concluídas e pendentes dentro do período.' },
    { label: 'A receber (pendente)', value: money(totals.pendingIncome) },
    { label: 'A pagar (pendente)', value: money(totals.pendingExpense) },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Visão geral"
        actions={
          <Button icon={<Plus className="size-4" />} onClick={() => openNew()}>
            Nova transação
          </Button>
        }
      />

      {!f.hasTransactions && <WelcomePanel />}

      <PeriodFilter />

      <section aria-label="Resumo do período" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Saldo disponível"
          tooltip="Saldo inicial + receitas concluídas − despesas concluídas, de todo o seu histórico. Não depende do período escolhido."
          value={money(f.balance)}
          valueClassName={f.balance < 0 ? 'text-expense' : undefined}
          footer={
            <span className="text-xs text-muted">
              Saldo inicial de <span className="num">{money(profile?.initial_balance_cents ?? 0)}</span>
            </span>
          }
        />
        <StatCard
          title="Receitas"
          tooltip="Soma das receitas concluídas no período. As pendentes ficam de fora."
          value={money(totals.income)}
          footer={<Delta current={totals.income} previous={previousTotals.income} />}
        />
        <StatCard
          title="Despesas"
          tooltip="Soma das despesas concluídas no período. As pendentes ficam de fora."
          value={money(totals.expense)}
          footer={<Delta current={totals.expense} previous={previousTotals.expense} inverse />}
        />
        <StatCard
          title="Resultado líquido"
          tooltip="Receitas menos despesas do período. Positivo significa que você gastou menos do que recebeu."
          value={`${totals.net > 0 ? '+ ' : totals.net < 0 ? '− ' : ''}${money(Math.abs(totals.net))}`}
          valueClassName={totals.net > 0 ? 'text-income' : totals.net < 0 ? 'text-expense' : undefined}
          footer={<Delta current={totals.net} previous={previousTotals.net} />}
        />
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title={`Receitas e despesas por ${unit}`} subtitle={f.label} />
          <ChartFrame empty={!hasPeriodData} emptyText="Nenhuma receita ou despesa concluída neste período.">
            <IncomeExpenseChart data={f.series} currency={currency} />
          </ChartFrame>
        </Card>
        <Card>
          <CardHeader title="Despesas por categoria" subtitle={`Concluídas · ${f.label}`} />
          {f.expenseBreakdown.length === 0 ? (
            <p className="px-5 py-12 text-center text-sm text-muted">Sem despesas concluídas neste período.</p>
          ) : (
            <CategoryBars slices={f.expenseBreakdown} fmt={money} limit={6} />
          )}
        </Card>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title={`Saldo ao fim de cada ${unit}`} subtitle={`${f.label} · inclui o saldo inicial`} />
          <ChartFrame
            empty={!f.hasTransactions && (profile?.initial_balance_cents ?? 0) === 0}
            emptyText="O saldo aparece aqui assim que você registrar movimentações."
          >
            <BalanceChart data={f.series} currency={currency} />
          </ChartFrame>
        </Card>
        <Card>
          <CardHeader title="Receitas e despesas nos últimos 12 meses" subtitle="Não muda com o filtro de período" />
          <ChartFrame empty={!hasHistory} emptyText="Sem movimentações concluídas nos últimos 12 meses.">
            <MonthlyHistoryChart data={f.history} currency={currency} />
          </ChartFrame>
        </Card>
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <Card className="overflow-hidden lg:col-span-2">
          <CardHeader
            title="Últimas transações"
            className="pb-3"
            action={
              <Link to="/transacoes" className="text-sm text-brand hover:underline">
                Ver todas
              </Link>
            }
          />
          {recent.length === 0 ? (
            <EmptyState
              icon={<ArrowLeftRight />}
              title="Nenhuma transação ainda"
              description="As suas movimentações mais recentes aparecem aqui."
              action={<Button onClick={() => openNew()}>Adicionar a primeira</Button>}
            />
          ) : (
            <CompactTransactionList transactions={recent} categoriesById={categoriesById} />
          )}
        </Card>

        <Card>
          <CardHeader title="Indicadores do período" subtitle={f.label} />
          <dl className="px-5 pb-2 pt-3">
            {indicators.map((i) => (
              <div key={i.label} className="flex items-center justify-between gap-3 border-t border-line py-3 first:border-0">
                <dt className="flex items-center gap-1 text-sm text-muted">
                  {i.label}
                  {i.hint && <Hint text={i.hint} />}
                </dt>
                <dd className={cn('num text-sm font-medium', i.tone)}>{i.value}</dd>
              </div>
            ))}
          </dl>
          {monthlyBudget !== null && (
            <div className="border-t border-line px-5 py-4">
              <div className="mb-2 flex items-center justify-between gap-3 text-sm">
                <span className="text-muted">Meta de gasto do mês</span>
                <span className="num">
                  {money(monthSpent)} <span className="text-muted">de {money(monthlyBudget)}</span>
                </span>
              </div>
              <ProgressBar
                percent={(monthSpent / monthlyBudget) * 100}
                tone={goalState === 'exceeded' ? 'expense' : goalState === 'warning' ? 'warn' : 'brand'}
                label="Uso da meta de gasto mensal"
              />
            </div>
          )}
        </Card>
      </section>
    </div>
  )
}
