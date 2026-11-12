import type { User } from '@supabase/supabase-js'
import { create } from 'zustand'
import { supabase } from '@/lib/supabase'
import * as budgetsApi from '@/services/budgets.service'
import * as categoriesApi from '@/services/categories.service'
import { errorText } from '@/services/errors'
import * as profileApi from '@/services/profile.service'
import * as recurringApi from '@/services/recurring.service'
import * as txApi from '@/services/transactions.service'
import type {
  Budget,
  Category,
  Profile,
  ProfilePatch,d
  RecurringInput,
  RecurringRule,
  Transaction,
  TransactionInput,
  TransactionType,
} from '@/types'
import { todayISO } from '@/utils/date'
import { dueOccurrences } from '@/utils/recurrence'
import { toast } from './ui.store'

type Status = 'idle' | 'loading' | 'ready' | 'error'

interface DataState {
  status: Status
  error: string | null
  userId: string | null
  profile: Profile | null
  categories: Category[]
  transactions: Transaction[]
  budgets: Budget[]
  recurring: RecurringRule[]

  load: (user: User) => Promise<void>
  reset: () => void

  saveProfile: (patch: ProfilePatch) => Promise<Profile>

  addTransaction: (input: TransactionInput) => Promise<Transaction>
  editTransaction: (id: string, input: TransactionInput) => Promise<Transaction>
  completeTransaction: (id: string) => Promise<void>
  removeTransaction: (id: string) => Promise<void>

  addCategory: (input: { name: string; type: TransactionType; color: string }) => Promise<Category>
  editCategory: (id: string, patch: { name: string; color: string }) => Promise<Category>
  removeCategory: (id: string, reassignTo?: string) => Promise<void>

  saveBudget: (categoryId: string, limitCents: number) => Promise<void>
  removeBudget: (id: string) => Promise<void>

  addRecurring: (input: RecurringInput) => Promise<RecurringRule>
  editRecurring: (id: string, input: RecurringInput) => Promise<RecurringRule>
  removeRecurring: (id: string) => Promise<void>
  runRecurring: () => Promise<number>
}

const sortCategories = (list: Category[]) =>
  [...list].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))

const sortTx = (list: Transaction[]) =>
  [...list].sort(
    (a, b) => b.date.localeCompare(a.date) || b.created_at.localeCompare(a.created_at),
  )

const initial = {
  status: 'idle' as Status,
  error: null,
  userId: null,
  profile: null,
  categories: [] as Category[],
  transactions: [] as Transaction[],
  budgets: [] as Budget[],
  recurring: [] as RecurringRule[],
}

let loading: Promise<void> | null = null
let loadingFor: string | null = null
let recurringRunning: Promise<number> | null = null
let recurringQueued = false

export const useDataStore = create<DataState>((set, get) => ({
  ...initial,

  load: (user) => {
    if (get().userId === user.id && get().status === 'ready') return Promise.resolve()
    if (loading && loadingFor === user.id) return loading
    loadingFor = user.id
    set({ status: 'loading', error: null, userId: user.id })

    loading = (async () => {
      try {
        // Confere no servidor se a sessão ainda é válida. Se o usuário foi apagado (ou a sessão
        // revogada), o navegador continua com um "login fantasma": encerramos e voltamos ao login.
        const { error: sessionError } = await supabase.auth.getUser()
        if (
          sessionError &&
          (sessionError.status === 401 || sessionError.status === 403 || sessionError.code === 'user_not_found')
        ) {
          await supabase.auth.signOut({ scope: 'local' })
          toast.info('Sua sessão expirou', 'Entre novamente para continuar.')
          return
        }

        const metaName = typeof user.user_metadata?.name === 'string' ? user.user_metadata.name : ''
        const fallbackName = metaName || (user.email ?? '').split('@')[0] || 'Usuário'

        let [profile, categories] = await Promise.all([
          profileApi.getProfile(user.id),
          categoriesApi.listCategories(),
        ])
        if (!profile) profile = await profileApi.createProfile(user.id, fallbackName)
        if (categories.length === 0) {
          await categoriesApi.seedDefaultCategories()
          categories = await categoriesApi.listCategories()
        }
        const [transactions, budgets, recurring] = await Promise.all([
          txApi.listTransactions(),
          budgetsApi.listBudgets(),
          recurringApi.listRecurring(),
        ])
        // Ignora a resposta se o usuário trocou/saiu enquanto carregava
        if (loadingFor !== user.id) return
        set({
          status: 'ready',
          error: null,
          profile,
          categories: sortCategories(categories),
          transactions: sortTx(transactions),
          budgets,
          recurring,
        })
        if (profile.onboarded) void get().runRecurring()
      } catch (err) {
        if (loadingFor === user.id) set({ status: 'error', error: errorText(err) })
      } finally {
        loading = null
      }
    })()
    return loading
  },

  reset: () => {
    loading = null
    loadingFor = null
    recurringRunning = null
    recurringQueued = false
    set({ ...initial })
  },

  // ------------------------------------------------------------ perfil
  saveProfile: async (patch) => {
    const userId = get().userId
    if (!userId) throw new Error('Sua sessão expirou. Entre novamente.')
    const profile = await profileApi.updateProfile(userId, patch)
    set({ profile })
    if (patch.onboarded) void get().runRecurring()
    return profile
  },

  // ------------------------------------------------------------ transações
  addTransaction: async (input) => {
    const t = await txApi.createTransaction(input)
    set((s) => ({ transactions: sortTx([t, ...s.transactions]) }))
    return t
  },
  editTransaction: async (id, input) => {
    const t = await txApi.updateTransaction(id, input)
    set((s) => ({ transactions: sortTx(s.transactions.map((x) => (x.id === id ? t : x))) }))
    return t
  },
  completeTransaction: async (id) => {
    const t = await txApi.setTransactionStatus(id, 'completed')
    set((s) => ({ transactions: s.transactions.map((x) => (x.id === id ? t : x)) }))
  },
  removeTransaction: async (id) => {
    await txApi.deleteTransaction(id)
    set((s) => ({ transactions: s.transactions.filter((x) => x.id !== id) }))
  },

  // ------------------------------------------------------------ categorias
  addCategory: async (input) => {
    const c = await categoriesApi.createCategory(input)
    set((s) => ({ categories: sortCategories([...s.categories, c]) }))
    return c
  },
  editCategory: async (id, patch) => {
    const c = await categoriesApi.updateCategory(id, patch)
    set((s) => ({ categories: sortCategories(s.categories.map((x) => (x.id === id ? c : x))) }))
    return c
  },
  removeCategory: async (id, reassignTo) => {
    await categoriesApi.deleteCategory(id, reassignTo)
    set((s) => ({
      categories: s.categories.filter((c) => c.id !== id),
      budgets: s.budgets.filter((b) => b.category_id !== id),
      transactions: reassignTo
        ? s.transactions.map((t) => (t.category_id === id ? { ...t, category_id: reassignTo } : t))
        : s.transactions,
      recurring: reassignTo
        ? s.recurring.map((r) => (r.category_id === id ? { ...r, category_id: reassignTo } : r))
        : s.recurring,
    }))
  },

  // ------------------------------------------------------------ orçamentos
  saveBudget: async (categoryId, limitCents) => {
    const existing = get().budgets.find((b) => b.category_id === categoryId)
    if (existing) {
      const b = await budgetsApi.updateBudget(existing.id, limitCents)
      set((s) => ({ budgets: s.budgets.map((x) => (x.id === b.id ? b : x)) }))
    } else {
      const b = await budgetsApi.createBudget(categoryId, limitCents)
      set((s) => ({ budgets: [...s.budgets, b] }))
    }
  },
  removeBudget: async (id) => {
    await budgetsApi.deleteBudget(id)
    set((s) => ({ budgets: s.budgets.filter((b) => b.id !== id) }))
  },

  // ------------------------------------------------------------ recorrentes
  addRecurring: async (input) => {
    const r = await recurringApi.createRecurring(input)
    set((s) => ({ recurring: [r, ...s.recurring] }))
    void get().runRecurring()
    return r
  },
  editRecurring: async (id, input) => {
    const r = await recurringApi.updateRecurring(id, input)
    set((s) => ({ recurring: s.recurring.map((x) => (x.id === id ? r : x)) }))
    void get().runRecurring()
    return r
  },
  removeRecurring: async (id) => {
    await recurringApi.deleteRecurring(id)
    set((s) => ({
      recurring: s.recurring.filter((r) => r.id !== id),
      // lançamentos já gerados continuam existindo, só perdem o vínculo com a regra
      transactions: s.transactions.map((t) => (t.recurring_id === id ? { ...t, recurring_id: null } : t)),
    }))
  },

  /**
   * Gera os lançamentos que já venceram. É idempotente: `generated_until` + a restrição
   * UNIQUE (recurring_id, date) no banco impedem qualquer duplicidade.
   * Retorna quantos lançamentos novos foram criados.
   */
  runRecurring: () => {
    // Já tem uma geração em andamento: pede uma nova rodada ao terminar (ex.: regra criada no meio).
    if (recurringRunning) {
      recurringQueued = true
      return recurringRunning
    }
    const processOnce = async (): Promise<number> => {
      const today = todayISO()
      let created = 0
      try {
        for (const rule of get().recurring) {
          if (!rule.active) continue
          const dates = dueOccurrences(rule, today)
          if (dates.length === 0) continue
          const rows = dates.map((date) => ({
            description: rule.description,
            amount_cents: rule.amount_cents,
            type: rule.type,
            category_id: rule.category_id,
            payment_method: rule.payment_method,
            status: rule.status,
            date,
            notes: rule.notes,
            recurring_id: rule.id,
          }))
          const inserted = await txApi.insertGenerated(rows)
          // Só marca como gerado até a última data processada (não "até hoje"), assim uma
          // data final no passado não fica reprocessando e uma regra nova não perde dias.
          const lastDate = dates[dates.length - 1]
          await recurringApi.markGenerated(rule.id, lastDate)
          set((s) => ({
            transactions: sortTx([...inserted, ...s.transactions]),
            recurring: s.recurring.map((r) => (r.id === rule.id ? { ...r, generated_until: lastDate } : r)),
          }))
          created += inserted.length
        }
        if (created > 0) {
          toast.info(
            created === 1 ? '1 lançamento recorrente criado' : `${created} lançamentos recorrentes criados`,
            'Gerados automaticamente a partir das suas regras de recorrência.',
          )
        }
      } catch (err) {
        toast.error('Não foi possível gerar os lançamentos recorrentes', errorText(err))
      }
      return created
    }

    // A trava só é liberada em `.finally` (sempre DEPOIS de atribuída). Liberar dentro da própria
    // função async falha quando ela termina de forma síncrona (sem regras): a trava ficaria presa.
    const run: Promise<number> = (async () => {
      let total = 0
      do {
        recurringQueued = false
        total += await processOnce()
      } while (recurringQueued)
      return total
    })().finally(() => {
      if (recurringRunning === run) recurringRunning = null
    })
    recurringRunning = run
    return run
  },
}))
