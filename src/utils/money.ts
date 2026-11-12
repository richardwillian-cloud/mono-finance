import type { CurrencyCode } from '@/types'

/** Maior valor aceito (centavos): 11 dígitos = 999.999.999,99. Cabe com folga em um inteiro seguro do JS e em bigint. */
export const MAX_CENTS = 99_999_999_999

const currencyFormatters = new Map<string, Intl.NumberFormat>()

function currencyFormatter(currency: CurrencyCode, compact = false): Intl.NumberFormat {
  const key = `${currency}:${compact}`
  let f = currencyFormatters.get(key)
  if (!f) {
    f = new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency,
      ...(compact ? { notation: 'compact', maximumFractionDigits: 1 } : {}),
    })
    currencyFormatters.set(key, f)
  }
  return f
}

const decimalFormatter = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

function safe(cents: number): number {
  return Object.is(cents, -0) ? 0 : cents
}

/** 123456 → "R$ 1.234,56" */
export function formatMoney(cents: number, currency: CurrencyCode = 'BRL'): string {
  return currencyFormatter(currency).format(safe(cents) / 100)
}

/** 123456 → "R$ 1,2 mil" (para eixos de gráficos) */
export function formatMoneyCompact(cents: number, currency: CurrencyCode = 'BRL'): string {
  return currencyFormatter(currency, true).format(safe(cents) / 100)
}

/** 123456 → "1.234,56" (sem símbolo) */
export function formatDecimal(cents: number): string {
  return decimalFormatter.format(safe(cents) / 100)
}

export function currencySymbol(currency: CurrencyCode): string {
  const part = currencyFormatter(currency)
    .formatToParts(0)
    .find((p) => p.type === 'currency')
  return part?.value ?? currency
}

/** Converte os dígitos digitados em centavos: "12345" → 12345. Ignora qualquer caractere não numérico. */
export function digitsToCents(raw: string): number {
  const digits = raw.replace(/\D/g, '').slice(0, 11)
  return digits === '' ? 0 : Number.parseInt(digits, 10)
}

/** Percentual com sinal para variações: 12.34 → "+12,3%" */
export function formatPercent(value: number, withSign = false): string {
  const f = new Intl.NumberFormat('pt-BR', {
    maximumFractionDigits: 1,
    signDisplay: withSign ? 'exceptZero' : 'auto',
  })
  return `${f.format(value)}%`
}
