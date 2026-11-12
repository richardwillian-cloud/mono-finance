import { describe, expect, it } from 'vitest'
import type { Budget, Category, Transaction } from '@/types'
import { addMonths, daysInclusive, endOfMonth, isValidISO, startOfWeek } from '../date'
import { centsToCsvNumber, sanitizeCsvText, toCSV } from '../export'
import {
  budgetState,
  buildBudgetProgress,
  buildSeries,
  categoryBreakdown,
  computeTotals,
  currentBalance,
  monthlyHistory,
  normalizeText,
  percentChange,
  savingsRate,
} from '../finance'
import { digitsToCents, formatMoney } from '../money'
import { defaultPeriod, getPreviousRange, getRange, shiftPeriod } from '../period'
import { dueOccurrences, nextOccurrence, occurrenceDate } from '../recurrence'

let seq = 0
function tx(p: Partial<Transaction>): Transaction {
  seq++
  return {
    id: `t${seq}`,
    user_id: 'u',
    description: 'x',
    amount_cents: 1000,
    type: 'expense',
    category_id: 'c1',
    payment_method: 'pix',
    status: 'completed',
    date: '2026-11-10',
    notes: null,
    recurring_id: null,
    created_at: `2026-11-10T00:00:${String(seq % 60).padStart(2, '0')}Z`,
    ...p,
  }
}

describe('saldo e totais', () => {
  const txs = [
    tx({ type: 'income', amount_cents: 500_000, date: '2026-11-05' }),
    tx({ type: 'expense', amount_cents: 120_050, date: '2026-11-06' }),
    tx({ type: 'expense', amount_cents: 99_900, date: '2026-11-07', status: 'pending' }),
    tx({ type: 'income', amount_cents: 70_000, date: '2026-11-08', status: 'pending' }),
    tx({ type: 'expense', amount_cents: 10_000, date: '2026-10-20' }),
  ]

  it('saldo = inicial + receitas concluídas − despesas concluídas (pendentes ignoradas)', () => {
    expect(currentBalance(100_000, txs)).toBe(100_000 + 500_000 - 120_050 - 10_000)
  })

  it('totais do período não contam pendentes como concluídas', () => {
    const t = computeTotals(txs, { start: '2026-11-01', end: '2026-11-30' })
    expect(t.income).toBe(500_000)
    expect(t.expense).toBe(120_050)
    expect(t.net).toBe(379_950)
    expect(t.pendingIncome).toBe(70_000)
    expect(t.pendingExpense).toBe(99_900)
    expect(t.count).toBe(4)
    expect(t.largestExpense).toBe(120_050)
  })

  it('variação percentual', () => {
    expect(percentChange(150, 100)).toBe(50)
    expect(percentChange(50, 100)).toBe(-50)
    expect(percentChange(10, 0)).toBeNull()
    expect(percentChange(0, 0)).toBe(0)
    expect(percentChange(-50, -100)).toBe(50)
  })

  it('taxa de poupança', () => {
    expect(savingsRate({ income: 1000, net: 250 })).toBe(25)
    expect(savingsRate({ income: 0, net: -10 })).toBeNull()
  })
})

describe('séries e categorias', () => {
  const txs = [
    tx({ type: 'income', amount_cents: 1000, date: '2026-10-31' }),
    tx({ type: 'expense', amount_cents: 300, date: '2026-11-02' }),
    tx({ type: 'income', amount_cents: 500, date: '2026-11-02' }),
    tx({ type: 'expense', amount_cents: 200, date: '2026-11-04', status: 'pending' }),
    tx({ type: 'expense', amount_cents: 100, date: '2026-11-03' }),
  ]

  it('série diária inclui dias vazios e saldo acumulado com saldo anterior', () => {
    const s = buildSeries(txs, { start: '2026-11-01', end: '2026-11-04' }, 'day', 50)
    expect(s.map((p) => p.key)).toEqual(['2026-11-01', '2026-11-02', '2026-11-03', '2026-11-04'])
    // abertura = 50 inicial + 1000 de 31/10
    expect(s[0].balance).toBe(1050)
    expect(s[1]).toMatchObject({ income: 500, expense: 300, net: 200, balance: 1250 })
    expect(s[2].balance).toBe(1150)
    expect(s[3].balance).toBe(1150) // pendente não entra
  })

  it('série mensal e histórico de 12 meses', () => {
    const h = monthlyHistory(txs, '2026-11-15', 12)
    expect(h).toHaveLength(12)
    expect(h[11].key).toBe('2026-11')
    expect(h[10].key).toBe('2026-10')
    expect(h[10].income).toBe(1000)
    expect(h[11].expense).toBe(400)
  })

  it('distribuição por categoria ordena e calcula percentuais', () => {
    const cats: Category[] = [
      { id: 'c1', user_id: 'u', name: 'A', type: 'expense', color: '#fff', created_at: '' },
      { id: 'c2', user_id: 'u', name: 'B', type: 'expense', color: '#000', created_at: '' },
    ]
    const list = [
      tx({ category_id: 'c1', amount_cents: 300 }),
      tx({ category_id: 'c2', amount_cents: 900 }),
      tx({ category_id: 'c2', amount_cents: 100, status: 'pending' }),
    ]
    const b = categoryBreakdown(list, cats, 'expense')
    expect(b.map((x) => x.name)).toEqual(['B', 'A'])
    expect(b[0].percent).toBe(75)
    expect(b[1].count).toBe(1)
  })
})

describe('orçamentos', () => {
  it('estados ok / warning / exceeded', () => {
    expect(budgetState(500, 1000, 80)).toBe('ok')
    expect(budgetState(800, 1000, 80)).toBe('warning')
    expect(budgetState(1000, 1000, 80)).toBe('warning')
    expect(budgetState(1001, 1000, 80)).toBe('exceeded')
  })

  it('acompanha gastos do mês, separando pendentes', () => {
    const budgets: Budget[] = [{ id: 'b', user_id: 'u', category_id: 'c1', limit_cents: 1000 }]
    const list = [
      tx({ amount_cents: 850, date: '2026-11-03' }),
      tx({ amount_cents: 100, date: '2026-11-04', status: 'pending' }),
      tx({ amount_cents: 999, date: '2026-10-30' }),
    ]
    const [p] = buildBudgetProgress(budgets, [], list, '2026-11-15', 80)
    expect(p.spent).toBe(850)
    expect(p.pending).toBe(100)
    expect(p.state).toBe('warning')
    expect(p.remaining).toBe(150)
  })
})

describe('recorrência', () => {
  it('mensal no dia 31 não "derrapa" e respeita fevereiro', () => {
    expect(occurrenceDate('2026-01-31', 'monthly', 1)).toBe('2026-02-28')
    expect(occurrenceDate('2026-01-31', 'monthly', 2)).toBe('2026-03-31')
    expect(occurrenceDate('2028-01-31', 'monthly', 1)).toBe('2028-02-29')
  })

  it('semanal e anual', () => {
    expect(occurrenceDate('2026-11-01', 'weekly', 2)).toBe('2026-11-15')
    expect(occurrenceDate('2024-02-29', 'yearly', 1)).toBe('2025-02-28')
  })

  it('gera só o que venceu e ainda não foi gerado (sem duplicar)', () => {
    const rule = { start_date: '2026-08-10', frequency: 'monthly' as const, end_date: null, generated_until: null }
    expect(dueOccurrences(rule, '2026-11-11')).toEqual(['2026-08-10', '2026-09-10', '2026-10-10', '2026-11-10'])
    const after = { ...rule, generated_until: '2026-11-11' }
    expect(dueOccurrences(after, '2026-11-11')).toEqual([])
    expect(dueOccurrences(after, '2026-12-10')).toEqual(['2026-12-10'])
  })

  it('respeita data final e não gera ocorrência futura', () => {
    const rule = { start_date: '2026-08-10', frequency: 'monthly' as const, end_date: '2026-09-30', generated_until: null }
    expect(dueOccurrences(rule, '2026-11-11')).toEqual(['2026-08-10', '2026-09-10'])
    expect(nextOccurrence(rule, '2026-11-11')).toBeNull()
    expect(nextOccurrence({ ...rule, end_date: null }, '2026-11-11')).toBe('2026-12-10')
  })

  it('início no futuro não gera nada', () => {
    const rule = { start_date: '2027-01-01', frequency: 'weekly' as const, end_date: null, generated_until: null }
    expect(dueOccurrences(rule, '2026-11-11')).toEqual([])
  })
})

describe('datas e períodos', () => {
  it('datas', () => {
    expect(isValidISO('2026-02-30')).toBe(false)
    expect(isValidISO('2028-02-29')).toBe(true)
    expect(addMonths('2026-12-15', 1)).toBe('2027-01-15')
    expect(addMonths('2026-01-15', -2)).toBe('2025-11-15')
    expect(endOfMonth('2026-02-10')).toBe('2026-02-28')
    expect(daysInclusive('2026-11-01', '2026-11-30')).toBe(30)
    expect(startOfWeek('2026-11-11')).toBe('2026-11-08') // domingo
  })

  it('mês anterior é o mês civil anterior', () => {
    const p = { ...defaultPeriod('2026-03-15') }
    expect(getRange(p)).toEqual({ start: '2026-03-01', end: '2026-03-31' })
    expect(getPreviousRange(p)).toEqual({ start: '2026-02-01', end: '2026-02-28' })
    expect(getRange(shiftPeriod(p, -1))).toEqual({ start: '2026-02-01', end: '2026-02-28' })
    expect(getRange(shiftPeriod({ ...p, anchor: '2026-12-10' }, 1))).toEqual({
      start: '2027-01-01',
      end: '2027-01-31',
    })
  })

  it('período personalizado: anterior tem mesma duração', () => {
    const p = { ...defaultPeriod('2026-11-11'), preset: 'custom' as const, customStart: '2026-11-10', customEnd: '2026-11-19' }
    expect(getPreviousRange(p)).toEqual({ start: '2026-10-31', end: '2026-11-09' })
  })
})

describe('dinheiro e exportação', () => {
  it('formata em reais e interpreta dígitos', () => {
    expect(formatMoney(123456).replace(/ /g, ' ')).toBe('R$ 1.234,56')
    expect(formatMoney(-5).replace(/ /g, ' ')).toBe('-R$ 0,05')
    expect(digitsToCents('R$ 1.234,56')).toBe(123456)
    expect(digitsToCents('')).toBe(0)
    expect(digitsToCents('99999999999999')).toBe(99_999_999_999)
  })

  it('CSV: números pt-BR, aspas e proteção contra fórmulas', () => {
    expect(centsToCsvNumber(123456)).toBe('1234,56')
    expect(centsToCsvNumber(-5)).toBe('-0,05')
    expect(sanitizeCsvText('=HYPERLINK("x")')).toBe(`'=HYPERLINK("x")`)
    expect(sanitizeCsvText('Mercado')).toBe('Mercado')
    const csv = toCSV([['a;b', 'c"d'], ['1', '2']])
    expect(csv).toBe('﻿"a;b";"c""d"\r\n1;2\r\n')
  })

  it('busca ignora acentos e maiúsculas', () => {
    expect(normalizeText('  Alimentação ')).toBe('alimentacao')
  })
})
