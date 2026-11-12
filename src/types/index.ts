export type ISODate = string // "AAAA-MM-DD"

export type TransactionType = 'income' | 'expense'
export type TransactionStatus = 'completed' | 'pending'
export type PaymentMethod =
  | 'dinheiro'
  | 'pix'
  | 'debito'
  | 'credito'
  | 'boleto'
  | 'transferencia'
  | 'outro'
export type Frequency = 'weekly' | 'monthly' | 'yearly'
export type CurrencyCode = 'BRL' | 'USD' | 'EUR' | 'GBP' | 'ARS' | 'MXN' | 'CAD' | 'CHF'

/** Tipos espelham as colunas do banco (snake_case). Valores monetários SEMPRE em centavos. */
export interface Profile {
  id: string
  name: string
  currency: CurrencyCode
  initial_balance_cents: number
  monthly_budget_cents: number | null
  budget_alert_percent: number
  default_payment_method: PaymentMethod
  onboarded: boolean
  created_at: string
}

export interface Category {
  id: string
  user_id: string
  name: string
  type: TransactionType
  color: string
  created_at: string
}

export interface Transaction {
  id: string
  user_id: string
  description: string
  amount_cents: number
  type: TransactionType
  category_id: string
  payment_method: PaymentMethod
  status: TransactionStatus
  date: ISODate
  notes: string | null
  recurring_id: string | null
  created_at: string
}

export interface RecurringRule {
  id: string
  user_id: string
  description: string
  amount_cents: number
  type: TransactionType
  category_id: string
  payment_method: PaymentMethod
  status: TransactionStatus
  frequency: Frequency
  start_date: ISODate
  end_date: ISODate | null
  generated_until: ISODate | null
  active: boolean
  notes: string | null
  created_at: string
}

export interface Budget {
  id: string
  user_id: string
  category_id: string
  limit_cents: number
}

export interface DateRange {
  start: ISODate
  end: ISODate
}

export type TransactionInput = Pick<
  Transaction,
  | 'description'
  | 'amount_cents'
  | 'type'
  | 'category_id'
  | 'payment_method'
  | 'status'
  | 'date'
  | 'notes'
>

export type RecurringInput = Pick<
  RecurringRule,
  | 'description'
  | 'amount_cents'
  | 'type'
  | 'category_id'
  | 'payment_method'
  | 'status'
  | 'frequency'
  | 'start_date'
  | 'end_date'
  | 'active'
  | 'notes'
>

export type ProfilePatch = Partial<
  Pick<
    Profile,
    | 'name'
    | 'currency'
    | 'initial_balance_cents'
    | 'monthly_budget_cents'
    | 'budget_alert_percent'
    | 'default_payment_method'
    | 'onboarded'
  >
>
