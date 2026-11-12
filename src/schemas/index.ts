import { z } from 'zod'
import { CATEGORY_COLORS, CURRENCY_CODES, FREQUENCIES, PAYMENT_METHODS } from '@/data/constants'
import { isValidISO } from '@/utils/date'
import { MAX_CENTS } from '@/utils/money'

const email = z
  .string()
  .trim()
  .min(1, 'Informe seu e-mail.')
  .pipe(z.email('Informe um e-mail válido, como nome@exemplo.com.'))

const newPassword = z
  .string()
  .min(8, 'A senha precisa ter pelo menos 8 caracteres.')
  .max(72, 'A senha pode ter no máximo 72 caracteres.')

const isoDate = z
  .string()
  .refine((v) => isValidISO(v), { message: 'Informe uma data válida.' })

const positiveCents = z
  .number({ error: 'Informe o valor.' })
  .int('Informe o valor.')
  .min(1, 'O valor precisa ser maior que zero.')
  .max(MAX_CENTS, 'Esse valor é alto demais.')

// ---------------------------------------------------------------- autenticação
export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Informe sua senha.'),
})
export type LoginValues = z.infer<typeof loginSchema>

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Informe seu nome.').max(80, 'Use no máximo 80 caracteres.'),
    email,
    password: newPassword,
    confirm: z.string().min(1, 'Repita a senha.'),
  })
  .refine((d) => d.password === d.confirm, { path: ['confirm'], message: 'As senhas não são iguais.' })
export type RegisterValues = z.infer<typeof registerSchema>

export const forgotSchema = z.object({ email })
export type ForgotValues = z.infer<typeof forgotSchema>

export const resetSchema = z
  .object({ password: newPassword, confirm: z.string().min(1, 'Repita a senha.') })
  .refine((d) => d.password === d.confirm, { path: ['confirm'], message: 'As senhas não são iguais.' })
export type ResetValues = z.infer<typeof resetSchema>

export const changePasswordSchema = z
  .object({
    current: z.string().min(1, 'Informe sua senha atual.'),
    password: newPassword,
    confirm: z.string().min(1, 'Repita a nova senha.'),
  })
  .refine((d) => d.password === d.confirm, { path: ['confirm'], message: 'As senhas não são iguais.' })
  .refine((d) => d.password !== d.current, {
    path: ['password'],
    message: 'A nova senha precisa ser diferente da atual.',
  })
export type ChangePasswordValues = z.infer<typeof changePasswordSchema>

// ---------------------------------------------------------------- perfil
export const profileSchema = z.object({
  name: z.string().trim().min(2, 'Informe seu nome.').max(80, 'Use no máximo 80 caracteres.'),
  currency: z.enum(CURRENCY_CODES),
  initial_balance_cents: z
    .number()
    .int()
    .min(-MAX_CENTS, 'Esse valor é alto demais.')
    .max(MAX_CENTS, 'Esse valor é alto demais.'),
  /** 0 = sem orçamento mensal geral. */
  monthly_budget_cents: z.number().int().min(0).max(MAX_CENTS, 'Esse valor é alto demais.'),
  budget_alert_percent: z
    .number({ error: 'Informe um valor entre 50 e 100.' })
    .int('Informe um número inteiro.')
    .min(50, 'Use um valor entre 50 e 100.')
    .max(100, 'Use um valor entre 50 e 100.'),
  default_payment_method: z.enum(PAYMENT_METHODS),
})
export type ProfileValues = z.infer<typeof profileSchema>

// ---------------------------------------------------------------- transações
export const transactionSchema = z.object({
  description: z
    .string()
    .trim()
    .min(2, 'Descreva a movimentação (mínimo 2 letras).')
    .max(120, 'Use no máximo 120 caracteres.'),
  amount_cents: positiveCents,
  type: z.enum(['income', 'expense']),
  category_id: z.string().min(1, 'Escolha uma categoria.'),
  date: isoDate,
  payment_method: z.enum(PAYMENT_METHODS),
  status: z.enum(['completed', 'pending']),
  notes: z.string().trim().max(500, 'Use no máximo 500 caracteres.'),
})
export type TransactionValues = z.infer<typeof transactionSchema>

// ---------------------------------------------------------------- categorias
export const categorySchema = z.object({
  name: z.string().trim().min(2, 'Dê um nome com pelo menos 2 letras.').max(30, 'Use no máximo 30 caracteres.'),
  color: z.enum(CATEGORY_COLORS, { error: 'Escolha uma cor.' }),
})
export type CategoryValues = z.infer<typeof categorySchema>

// ---------------------------------------------------------------- recorrência
export const recurringSchema = z
  .object({
    description: z
      .string()
      .trim()
      .min(2, 'Descreva o lançamento (mínimo 2 letras).')
      .max(120, 'Use no máximo 120 caracteres.'),
    amount_cents: positiveCents,
    type: z.enum(['income', 'expense']),
    category_id: z.string().min(1, 'Escolha uma categoria.'),
    payment_method: z.enum(PAYMENT_METHODS),
    status: z.enum(['completed', 'pending']),
    frequency: z.enum(FREQUENCIES),
    start_date: isoDate,
    /** Vazio = sem data para terminar. */
    end_date: z.string().refine((v) => v === '' || isValidISO(v), { message: 'Informe uma data válida.' }),
    active: z.boolean(),
    notes: z.string().trim().max(500, 'Use no máximo 500 caracteres.'),
  })
  .refine((d) => d.end_date === '' || d.end_date >= d.start_date, {
    path: ['end_date'],
    message: 'A data final não pode ser anterior à data de início.',
  })
export type RecurringValues = z.infer<typeof recurringSchema>

// ---------------------------------------------------------------- orçamento
export const budgetSchema = z.object({ limit_cents: positiveCents })
export type BudgetValues = z.infer<typeof budgetSchema>
