import type { CurrencyCode, Frequency, PaymentMethod, TransactionStatus, TransactionType } from '@/types'

export const PAYMENT_METHODS = [
  'dinheiro',
  'pix',
  'debito',
  'credito',
  'boleto',
  'transferencia',
  'outro',
] as const satisfies readonly PaymentMethod[]

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  dinheiro: 'Dinheiro',
  pix: 'Pix',
  debito: 'Cartão de débito',
  credito: 'Cartão de crédito',
  boleto: 'Boleto',
  transferencia: 'Transferência',
  outro: 'Outro',
}

export const STATUS_LABELS: Record<TransactionStatus, string> = {
  completed: 'Concluída',
  pending: 'Pendente',
}

export const TYPE_LABELS: Record<TransactionType, string> = {
  income: 'Receita',
  expense: 'Despesa',
}

export const FREQUENCIES = ['weekly', 'monthly', 'yearly'] as const satisfies readonly Frequency[]

export const FREQUENCY_LABELS: Record<Frequency, string> = {
  weekly: 'Toda semana',
  monthly: 'Todo mês',
  yearly: 'Todo ano',
}

export const CURRENCIES: ReadonlyArray<{ code: CurrencyCode; label: string }> = [
  { code: 'BRL', label: 'Real brasileiro (R$)' },
  { code: 'USD', label: 'Dólar americano (US$)' },
  { code: 'EUR', label: 'Euro (€)' },
  { code: 'GBP', label: 'Libra esterlina (£)' },
  { code: 'ARS', label: 'Peso argentino (ARS)' },
  { code: 'MXN', label: 'Peso mexicano (MX$)' },
  { code: 'CAD', label: 'Dólar canadense (CA$)' },
  { code: 'CHF', label: 'Franco suíço (CHF)' },
]

export const CURRENCY_CODES = CURRENCIES.map((c) => c.code) as [CurrencyCode, ...CurrencyCode[]]

/** Paleta oferecida ao criar/editar categorias. */
export const CATEGORY_COLORS = [
  '#2ECC8F',
  '#3BC9DB',
  '#3478F6',
  '#5B8DEF',
  '#A78BFA',
  '#EC4899',
  '#F0596B',
  '#FB923C',
  '#F59E0B',
  '#34D399',
  '#22D3EE',
  '#8995A8',
] as const

export const DEFAULT_CATEGORIES: ReadonlyArray<{
  name: string
  type: TransactionType
  color: string
}> = [
  { name: 'Salário', type: 'income', color: '#2ECC8F' },
  { name: 'Vendas', type: 'income', color: '#3BC9DB' },
  { name: 'Serviços', type: 'income', color: '#5B8DEF' },
  { name: 'Investimentos', type: 'income', color: '#A78BFA' },
  { name: 'Outras receitas', type: 'income', color: '#8995A8' },
  { name: 'Alimentação', type: 'expense', color: '#F59E0B' },
  { name: 'Moradia', type: 'expense', color: '#3478F6' },
  { name: 'Transporte', type: 'expense', color: '#22D3EE' },
  { name: 'Saúde', type: 'expense', color: '#F0596B' },
  { name: 'Lazer', type: 'expense', color: '#A78BFA' },
  { name: 'Assinaturas', type: 'expense', color: '#EC4899' },
  { name: 'Educação', type: 'expense', color: '#34D399' },
  { name: 'Compras', type: 'expense', color: '#FB923C' },
  { name: 'Outras despesas', type: 'expense', color: '#8995A8' },
]
