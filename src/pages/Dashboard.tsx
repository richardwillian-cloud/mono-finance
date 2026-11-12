import { ArrowLeftRight, Gauge, PiggyBank, Plus, Scale, TrendingDown, TrendingUp, Wallet } from 'lucide-react'
import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { PeriodFilter } from '@/components/PeriodFilter'
import {
  BalanceChart,
  CategoryDonut,
  ChartFrame,
  IncomeExpenseChart,
  MonthlyHistoryChart,
} from '@/components/charts/ChartFrame'
import { Delta, StatCard } from '@/components/dashboard/StatCard'
import { CompactTransactionList } from '@/components/transactions/TransactionList'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader, PageHeader } from '@/components/ui/Display'
import { EmptyState } from '@/components/ui/Feedback'
import { Hint } from '@/components/ui/Field'
import { useCurrency, useFinance, useMoney } from '@/hooks/useFinance'
import { useDataStore } from '@/stores/data.store'
import { useEditorStore } from '@/stores/editor.store'
import { cn } from '@/utils/cn'
import { daysInclusive, formatWeekday, todayISO } from '@/utils/date'
import { monthSpending, savingsRate } from '@/utils/finance'
import { formatPercent } from '@/utils/money'
import { buildSummary } from '@/utils/summary'

function WelcomePanel() {
  const openNew = useEditorStore((s) => s.openNew)
  const steps = [
    {
      title: 'Registre uma receita',
      text: 'Salário, venda, serviço… tudo que entra.',
      action: (
        <Button size="sm" icon={<TrendingUp className="size-4" />} onClick={() => openNew('income')}>
          Adicionar receita
        </Button>
      ),
    },
    {
      title: 'Registre uma despesa',
      text: 'Mercado, aluguel, transporte… tudo que sai.',
      action: (
        <Button size="sm" variant="secondary" icon={<TrendingDown className="size-4" />} onClick={() => openNew('expense')}>
          Adicionar despesa
        </Button>
      ),
    },
    {
      title: 'Defina um orçamento',
      text: 'Coloque limites por categoria e receba alertas.',
      action: (
        <Link to="/orcamentos">
          <Button size="sm" variant="secondary" icon={<PiggyBank className="size-4" />}>
            Criar orçamento
          </Button>
        </Link>
      ),
    },
  ]
  return (
    <Card className="border-brand/25 bg-gradient-to-br from-brand/[0.1] via-surface to-surface p-6">
      <h2 className="text-lg font-semibold tracking-tight">Vamos começar? Sua conta está vazia.</h2>
      <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted">
        Nada aqui é de exemplo: tudo que você vir neste painel vai ser calculado a partir dos seus próprios lançamentos.
        Comece por um destes passos:
      </p>
      <ol className="mt-5 grid gap-3 md:grid-cols-3">
        {steps.map((s, i) => (
          <li key={s.title} className="flex flex-col justify-between gap-4 rounded-xl border border-line bg-base/50 p-4">
            <div>
              <span className="mb-2 grid size-6 place-items-center rounded-full bg-brand/20 text-xs font-semibold text-brand">
                {i + 1}
              </span>
              <p className="font-medium">{s.title}</p>
              <p className="mt-0.5 text-sm text-muted">{s.text}</p>
            </div>
            <div>{s.action}</div>
          </li>
        ))}
      </ol>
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
  const firstName = (profile?.name ?? '').trim().split(/\s+/)[0]
  const today = todayISO()

  const { totals, previousTotals } = f
  const rate = savingsRate(totals)
  const topExpense = f.expenseBreakdown[0]
  const summary = buildSummary({
    label: f.label,
    totals,
    previous: previousTotals,
    topExpense,
    fmt: money,
  })

  // média diária considera só os dias já transcorridos do período
  const elapsedEnd = f.range.end < today ? f.range.end : today
  const elapsedDays = f.range.start > today ? 0 : daysInclusive(f.range.start, elapsedEnd)
  const dailyAverage = elapsedDays > 0 ? Math.round(totals.expense / elapsedDays) : 0

  // uso do orçamento mensal geral (mês corrente)
  const monthlyBudget = profile?.monthly_budget_cents ?? null
  const monthSpent = useMemo(() => {
    let total = 0
    for (const v of monthSpending(transactions, today).values()) total += v.completed
    return total
  }, [transactions, today])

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
      hint: 'Total de despesas concluídas dividido pelos dias já transcorridos do período.',
    },
    {
      label: 'Maior despesa',
      value: totals.largestExpense > 0 ? money(totals.largestExpense) : '—',
    },
    { label: 'Movimentações', value: String(totals.count), hint: 'Concluídas e pendentes dentro do período.' },
    {
      label: 'A pagar (pendente)',
      value: money(totals.pendingExpense),
      tone: totals.pendingExpense > 0 ? 'text-warn' : undefined,
    },
    {
      label: 'A receber (pendente)',
      value: money(totals.pendingIncome),
      tone: totals.pendingIncome > 0 ? 'text-warn' : undefined,
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title={firstName ? `Olá, ${firstName}` : 'Dashboard'}
        subtitle={`${formatWeekday(today)} — veja como estão suas finanças.`}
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
          highlight
          tone="brand"
          icon={<Wallet className="size-[1.15rem]" />}
          tooltip="Saldo inicial + receitas concluídas − despesas concluídas, de todo o seu histórico. Não depende do período escolhido."
          value={money(f.balance)}
          valueClassName={f.balance < 0 ? 'text-expense' : undefined}
          footer={
            <span className="text-xs text-muted">
              Saldo inicial: <span className="num">{money(profile?.initial_balance_cents ?? 0)}</span>
            </span>
          }
        />
        <StatCard
          title="Receitas"
          tone="income"
          icon={<TrendingUp className="size-[1.15rem]" />}
          tooltip="Soma das receitas concluídas no período. As pendentes ficam de fora."
          value={money(totals.income)}
          footer={<Delta current={totals.income} previous={previousTotals.income} />}
        />
        <StatCard
          title="Despesas"
          tone="expense"
          icon={<TrendingDown className="size-[1.15rem]" />}
          tooltip="Soma das despesas concluídas no período. As pendentes ficam de fora."
          value={money(totals.expense)}
          footer={<Delta current={totals.expense} previous={previousTotals.expense} inverse />}
        />
        <StatCard
          title="Resultado líquido"
          tone={totals.net >= 0 ? 'income' : 'expense'}
          icon={<Scale className="size-[1.15rem]" />}
          tooltip="Receitas menos despesas do período. Positivo significa que você gastou menos do que recebeu."
          value={`${totals.net > 0 ? '+ ' : totals.net < 0 ? '− ' : ''}${money(Math.abs(totals.net))}`}
          valueClassName={totals.net > 0 ? 'text-income' : totals.net < 0 ? 'text-expense' : undefined}
          footer={<Delta current={totals.net} previous={previousTotals.net} />}
        />
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Evolução das receitas e despesas" subtitle={f.granularity === 'day' ? 'Por dia' : 'Por mês'} />
          <ChartFrame empty={!hasPeriodData} emptyText="Nenhuma receita ou despesa concluída neste período.">
            <IncomeExpenseChart data={f.series} currency={currency} />
          </ChartFrame>
        </Card>
        <Card>
          <CardHeader title="Gastos por categoria" subtitle="Despesas concluídas no período" />
          <ChartFrame empty={f.expenseBreakdown.length === 0} emptyText="Sem despesas concluídas neste período.">
            <CategoryDonut slices={f.expenseBreakdown} currency={currency} centerLabel="Despesas" />
          </ChartFrame>
        </Card>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Fluxo financeiro" subtitle="Saldo acumulado ao longo do período" />
          <ChartFrame empty={!f.hasTransactions && (profile?.initial_balance_cents ?? 0) === 0} emptyText="O saldo aparece aqui assim que você registrar movimentações.">
            <BalanceChart data={f.series} currency={currency} />
          </ChartFrame>
        </Card>
        <Card>
          <CardHeader title="Histórico mensal" subtitle="Últimos 12 meses" />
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
              icon={<ArrowLeftRight className="size-6" />}
              title="Nenhuma transação ainda"
              description="As suas movimentações mais recentes aparecem aqui."
              action={<Button onClick={() => openNew()}>Adicionar a primeira</Button>}
            />
          ) : (
            <CompactTransactionList transactions={recent} categoriesById={categoriesById} />
          )}
        </Card>

        <Card>
          <CardHeader title="Categorias com maiores gastos" subtitle="No período selecionado" />
          <div className="space-y-4 p-5">
            {f.expenseBreakdown.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted">Sem despesas concluídas neste período.</p>
            ) : (
              f.expenseBreakdown.slice(0, 5).map((c) => (
                <div key={c.categoryId}>
                  <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
                    <span className="flex min-w-0 items-center gap-2">
                      <span aria-hidden className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: c.color }} />
                      <span className="truncate">{c.name}</span>
                    </span>
                    <span className="num shrink-0 font-medium">{money(c.total)}</span>
                  </div>
                  <div
                    role="progressbar"
                    aria-label={`${c.name}: ${formatPercent(c.percent)} das despesas`}
                    aria-valuenow={Math.round(c.percent)}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className="h-1.5 overflow-hidden rounded-full bg-white/8"
                  >
                    <div className="h-full rounded-full" style={{ width: `${c.percent}%`, backgroundColor: c.color }} />
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Indicadores de desempenho" subtitle={f.label} />
          <dl className="grid grid-cols-2 gap-px p-5 pt-4 sm:grid-cols-3">
            {indicators.map((i) => (
              <div key={i.label} className="py-2 pr-3">
                <dt className="flex items-center gap-1 text-xs text-muted">
                  {i.label}
                  {i.hint && <Hint text={i.hint} />}
                </dt>
                <dd className={cn('num mt-1 text-lg font-semibold', i.tone)}>{i.value}</dd>
              </div>
            ))}
          </dl>
          {monthlyBudget !== null && (
            <div className="border-t border-line px-5 py-4">
              <div className="mb-2 flex items-center justify-between text-sm">
                <span className="flex items-center gap-1.5 text-muted">
                  <Gauge className="size-4" /> Meta de gasto do mês
                </span>
                <span className="num">
                  {money(monthSpent)} <span className="text-muted">de {money(monthlyBudget)}</span>
                </span>
              </div>
              <div
                role="progressbar"
                aria-label="Uso da meta de gasto mensal"
                aria-valuenow={Math.min(100, Math.round((monthSpent / monthlyBudget) * 100))}
                aria-valuemin={0}
                aria-valuemax={100}
                className="h-2 overflow-hidden rounded-full bg-white/8"
              >
                <div
                  className={cn(
                    'h-full rounded-full',
                    monthSpent > monthlyBudget
                      ? 'bg-expense'
                      : (monthSpent / monthlyBudget) * 100 >= (profile?.budget_alert_percent ?? 80)
                        ? 'bg-warn'
                        : 'bg-income',
                  )}
                  style={{ width: `${Math.min(100, (monthSpent / monthlyBudget) * 100)}%` }}
                />
              </div>
            </div>
          )}
        </Card>

        <Card>
          <CardHeader title="Resumo financeiro" subtitle={f.label} />
          <ul className="space-y-3 p-5 text-sm leading-relaxed">
            {summary.map((line) => (
              <li key={line} className="flex gap-3">
                <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-brand" />
                <span className="text-fg/90">{line}</span>
              </li>
            ))}
          </ul>
        </Card>
      </section>
    </div>
  )
}
