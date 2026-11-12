import { Download, FileText } from 'lucide-react'
import { useMemo, useState } from 'react'
import { PeriodFilter } from '@/components/PeriodFilter'
import {
  BalanceChart,
  CategoryDonut,
  ChartFrame,
  IncomeExpenseChart,
  MonthlyHistoryChart,
} from '@/components/charts/ChartFrame'
import { Delta } from '@/components/dashboard/StatCard'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader, PageHeader } from '@/components/ui/Display'
import { useCurrency, useFinance, useMoney, usePeriod } from '@/hooks/useFinance'
import { errorText } from '@/services/errors'
import { useDataStore } from '@/stores/data.store'
import { toast } from '@/stores/ui.store'
import { formatDateBR } from '@/utils/date'
import { downloadFile, toCSV } from '@/utils/export'
import { buildCsvRows, reportTransactions, type ReportData } from '@/utils/reportData'
import { formatPercent } from '@/utils/money'
import { savingsRate } from '@/utils/finance'

export default function Reports() {
  const f = useFinance()
  const period = usePeriod()
  const money = useMoney()
  const currency = useCurrency()
  const transactions = useDataStore((s) => s.transactions)
  const categories = useDataStore((s) => s.categories)
  const [pdfBusy, setPdfBusy] = useState(false)

  const previousLabel = `${formatDateBR(f.previousRange.start)} a ${formatDateBR(f.previousRange.end)}`
  const rate = savingsRate(f.totals)
  const hasPeriodData = f.series.some((p) => p.income > 0 || p.expense > 0)
  const hasHistory = f.history.some((p) => p.income > 0 || p.expense > 0)

  const reportData = useMemo<ReportData>(
    () => ({
      title: 'Relatório financeiro',
      rangeLabel: period.label,
      range: f.range,
      totals: f.totals,
      previousTotals: f.previousTotals,
      previousLabel: `Anterior (${previousLabel})`,
      expenseBreakdown: f.expenseBreakdown,
      incomeBreakdown: f.incomeBreakdown,
      transactions: reportTransactions(transactions, f.range),
    }),
    [period.label, f, previousLabel, transactions],
  )

  const fileStem = `mono-finance-${f.range.start}_a_${f.range.end}`

  function exportCsv() {
    try {
      downloadFile(`${fileStem}.csv`, toCSV(buildCsvRows(reportData, categories)), 'text/csv;charset=utf-8')
      toast.success('CSV exportado', 'Abra no Excel ou Google Planilhas.')
    } catch (err) {
      toast.error('Não foi possível exportar', errorText(err))
    }
  }

  async function exportPdf() {
    setPdfBusy(true)
    try {
      const { buildReportPdf } = await import('@/utils/pdf')
      downloadFile(`${fileStem}.pdf`, buildReportPdf(reportData, categories, currency), 'application/pdf')
      toast.success('PDF exportado')
    } catch (err) {
      toast.error('Não foi possível gerar o PDF', errorText(err))
    } finally {
      setPdfBusy(false)
    }
  }

  const compareRows = [
    { label: 'Receitas', cur: f.totals.income, prev: f.previousTotals.income, inverse: false },
    { label: 'Despesas', cur: f.totals.expense, prev: f.previousTotals.expense, inverse: true },
    { label: 'Resultado líquido', cur: f.totals.net, prev: f.previousTotals.net, inverse: false },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Relatórios"
        subtitle="Entenda para onde vai o seu dinheiro e exporte quando precisar."
        actions={
          <>
            <Button variant="secondary" icon={<Download className="size-4" />} onClick={exportCsv}>
              Exportar CSV
            </Button>
            <Button icon={<FileText className="size-4" />} loading={pdfBusy} onClick={() => void exportPdf()}>
              Exportar PDF
            </Button>
          </>
        }
      />

      <PeriodFilter />

      <Card>
        <CardHeader title="Resumo do período" subtitle={`${period.label} — comparado com ${previousLabel}`} />
        <div className="overflow-x-auto p-5">
          <table className="w-full min-w-[30rem] text-left text-sm">
            <thead>
              <tr className="text-xs uppercase tracking-wider text-muted">
                <th className="pb-3 font-medium">Indicador</th>
                <th className="pb-3 text-right font-medium">Este período</th>
                <th className="pb-3 text-right font-medium">Anterior</th>
                <th className="pb-3 pl-6 font-medium">Variação</th>
              </tr>
            </thead>
            <tbody>
              {compareRows.map((r) => (
                <tr key={r.label} className="border-t border-line">
                  <td className="py-3 font-medium">{r.label}</td>
                  <td className="num py-3 text-right">{money(r.cur)}</td>
                  <td className="num py-3 text-right text-muted">{money(r.prev)}</td>
                  <td className="py-3 pl-6">
                    <Delta current={r.cur} previous={r.prev} inverse={r.inverse} />
                  </td>
                </tr>
              ))}
              <tr className="border-t border-line">
                <td className="py-3 font-medium">Taxa de poupança</td>
                <td className="num py-3 text-right">{rate === null ? '—' : formatPercent(rate)}</td>
                <td className="num py-3 text-right text-muted">
                  {savingsRate(f.previousTotals) === null ? '—' : formatPercent(savingsRate(f.previousTotals) ?? 0)}
                </td>
                <td />
              </tr>
            </tbody>
          </table>
          <p className="mt-4 text-xs text-muted">
            Só movimentações concluídas entram nos totais. Pendentes: {money(f.totals.pendingIncome)} a receber e{' '}
            {money(f.totals.pendingExpense)} a pagar.
          </p>
        </div>
      </Card>

      <section className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Receitas versus despesas" subtitle={f.granularity === 'day' ? 'Por dia' : 'Por mês'} />
          <ChartFrame empty={!hasPeriodData} emptyText="Nenhuma movimentação concluída neste período.">
            <IncomeExpenseChart data={f.series} currency={currency} />
          </ChartFrame>
        </Card>
        <Card>
          <CardHeader title="Evolução financeira" subtitle="Saldo acumulado" />
          <ChartFrame empty={!f.hasTransactions} emptyText="Registre movimentações para acompanhar a evolução.">
            <BalanceChart data={f.series} currency={currency} />
          </ChartFrame>
        </Card>
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Resultado líquido por mês" subtitle="Últimos 12 meses" />
          <ChartFrame empty={!hasHistory} emptyText="Sem movimentações concluídas nos últimos 12 meses.">
            <MonthlyHistoryChart data={f.history} currency={currency} />
          </ChartFrame>
        </Card>
        <Card>
          <CardHeader title="Distribuição de gastos" subtitle="Despesas por categoria" />
          <ChartFrame empty={f.expenseBreakdown.length === 0} emptyText="Sem despesas concluídas neste período.">
            <CategoryDonut slices={f.expenseBreakdown} currency={currency} centerLabel="Despesas" />
          </ChartFrame>
        </Card>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        {(
          [
            { title: 'Categorias de despesa mais utilizadas', slices: f.expenseBreakdown, tone: 'text-expense' },
            { title: 'Categorias de receita mais utilizadas', slices: f.incomeBreakdown, tone: 'text-income' },
          ] as const
        ).map(({ title, slices, tone }) => (
          <Card key={title}>
            <CardHeader title={title} subtitle="Ordenadas por valor" />
            <div className="overflow-x-auto p-5">
              {slices.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted">Sem dados neste período.</p>
              ) : (
                <table className="w-full min-w-[22rem] text-left text-sm">
                  <thead>
                    <tr className="text-xs uppercase tracking-wider text-muted">
                      <th className="pb-2 font-medium">Categoria</th>
                      <th className="pb-2 text-right font-medium">Lanç.</th>
                      <th className="pb-2 text-right font-medium">Total</th>
                      <th className="pb-2 text-right font-medium">%</th>
                    </tr>
                  </thead>
                  <tbody>
                    {slices.map((c) => (
                      <tr key={c.categoryId} className="border-t border-line">
                        <td className="py-2.5">
                          <span className="flex items-center gap-2">
                            <span aria-hidden className="size-2.5 rounded-full" style={{ backgroundColor: c.color }} />
                            {c.name}
                          </span>
                        </td>
                        <td className="num py-2.5 text-right text-muted">{c.count}</td>
                        <td className={`num py-2.5 text-right font-medium ${tone}`}>{money(c.total)}</td>
                        <td className="num py-2.5 text-right text-muted">{formatPercent(c.percent)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </Card>
        ))}
      </section>
    </div>
  )
}
