import { supabase } from '@/lib/supabase'
import type { Budget, Category, Profile, RecurringRule, Transaction } from '@/types'
import { unwrap } from './errors'

export interface ExportBundle {
  exported_at: string
  app: 'MONO Finance'
  profile: Profile
  categories: Category[]
  transactions: Transaction[]
  recurring_rules: RecurringRule[]
  budgets: Budget[]
}

/** Exclui a conta e TODOS os dados do usuário (função segura `delete_my_account` no banco). */
export async function deleteAccount(): Promise<void> {
  unwrap(await supabase.rpc('delete_my_account'))
  await supabase.auth.signOut({ scope: 'local' })
}
