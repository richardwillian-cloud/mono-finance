/**
 * Geração do PDF do relatório. Este módulo é importado dinamicamente (import()) apenas quando
 * a pessoa clica em "Exportar PDF", para não pesar o carregamento inicial do app.
 */
import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import type { Category, CurrencyCode } from '@/types'
import { PAYMENT_METHOD_LABELS, STATUS_LABELS, TYPE_LABELS } from '@/data/constants'
import { formatDateBR, todayISO } from './date'
import { formatMoney, formatPercent } from './money'
import type { ReportData } from './reportData'

const BLUE: [number, number, number] = [52, 120, 246]
const INK: [number, number, number] = [24, 34, 52]
const MUTED: [number, number, number] = [110, 122, 142]

export function buildReportPdf(data: ReportData, categories: readonly Category[], currency: CurrencyCode): Blob {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' })
  const money = (c: number) => formatMoney(c, currency).replace(/ /g, ' ')
  const byId = new Map(categories.map((c) => [c.id, c.name]))
  const pageW = doc.internal.pageSize.getWidth()
  const margin = 40

  // cabeçalho
  doc.setFillColor(...BLUE)
  doc.rect(0, 0, pageW, 70, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(20)
  doc.text('MONO Finance', margin, 36)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(11)
  doc.text(`${data.title} — ${data.rangeLabel}`, margin, 56)

  // resumo
  doc.setTextColor(...INK)
  let y = 100
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(13)
  doc.text('Resumo do período', margin, y)
  autoTable(doc, {
    startY: y + 10,
    margin: { left: margin, right: margin },
    theme: 'grid',
    styles: { fontSize: 10, cellPadding: 6, textColor: INK },
    headStyles: { fillColor: BLUE, textColor: 255 },
    head: [['Indicador', 'Período', data.previousLabel]],
    body: [
      ['Receitas concluídas', money(data.totals.income), money(data.previousTotals.income)],
      ['Despesas concluídas', money(data.totals.expense), money(data.previousTotals.expense)],
      ['Resultado líquido', money(data.totals.net), money(data.previousTotals.net)],
      ['A receber (pendente)', money(data.totals.pendingIncome), money(data.previousTotals.pendingIncome)],
      ['A pagar (pendente)', money(data.totals.pendingExpense), money(data.previousTotals.pendingExpense)],
    ],
    columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' } },
  })

  // categorias de despesa
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 26
  if (data.expenseBreakdown.length > 0) {
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(13)
    doc.text('Despesas por categoria', margin, y)
    autoTable(doc, {
      startY: y + 10,
      margin: { left: margin, right: margin },
      theme: 'striped',
      styles: { fontSize: 10, cellPadding: 5, textColor: INK },
      headStyles: { fillColor: BLUE, textColor: 255 },
      head: [['Categoria', 'Lançamentos', 'Total', '% das despesas']],
      body: data.expenseBreakdown.map((c) => [c.name, String(c.count), money(c.total), formatPercent(c.percent)]),
      columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' } },
    })
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 26
  }

  if (data.incomeBreakdown.length > 0) {
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(13)
    doc.text('Receitas por categoria', margin, y)
    autoTable(doc, {
      startY: y + 10,
      margin: { left: margin, right: margin },
      theme: 'striped',
      styles: { fontSize: 10, cellPadding: 5, textColor: INK },
      headStyles: { fillColor: BLUE, textColor: 255 },
      head: [['Categoria', 'Lançamentos', 'Total', '% das receitas']],
      body: data.incomeBreakdown.map((c) => [c.name, String(c.count), money(c.total), formatPercent(c.percent)]),
      columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' } },
    })
  }

  // movimentações
  doc.addPage()
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(13)
  doc.setTextColor(...INK)
  doc.text('Movimentações do período', margin, 50)
  if (data.transactions.length === 0) {
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(10)
    doc.setTextColor(...MUTED)
    doc.text('Nenhuma movimentação neste período.', margin, 72)
  } else {
    autoTable(doc, {
      startY: 60,
      margin: { left: margin, right: margin },
      theme: 'striped',
      styles: { fontSize: 8.5, cellPadding: 4, textColor: INK },
      headStyles: { fillColor: BLUE, textColor: 255 },
      head: [['Data', 'Descrição', 'Categoria', 'Tipo', 'Pagamento', 'Situação', 'Valor']],
      body: data.transactions.map((t) => [
        formatDateBR(t.date),
        t.description,
        byId.get(t.category_id) ?? '—',
        TYPE_LABELS[t.type],
        PAYMENT_METHOD_LABELS[t.payment_method],
        STATUS_LABELS[t.status],
        `${t.type === 'income' ? '+' : '-'} ${money(t.amount_cents)}`,
      ]),
      columnStyles: { 6: { halign: 'right', cellWidth: 80 }, 1: { cellWidth: 120 } },
    })
  }

  // rodapé com numeração
  const pages = doc.getNumberOfPages()
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8)
    doc.setTextColor(...MUTED)
    const h = doc.internal.pageSize.getHeight()
    doc.text(`Gerado pelo MONO Finance em ${formatDateBR(todayISO())}`, margin, h - 22)
    doc.text(`Página ${i} de ${pages}`, pageW - margin, h - 22, { align: 'right' })
  }

  return doc.output('blob')
}
