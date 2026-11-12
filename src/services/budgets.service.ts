import { supabase } from '@/lib/supabase'
import type { Budget } from '@/types'
import { unwrap } from './errors'

export async function listBudgets(): Promise<Budget[]> {
  const res = await supabase.from('budgets').select('id,user_id,category_id,limit_cents')
  return unwrap(res) as Budget[]
}

export async function createBudget(categoryId: string, limitCents: number): Promise<Budget> {
  const res = await supabase
    .from('budgets')
    .insert({ category_id: categoryId, limit_cents: limitCents })
    .select('id,user_id,category_id,limit_cents')
    .single()
  return unwrap(res) as Budget
}

export async function updateBudget(id: string, limitCents: number): Promise<Budget> {
  const res = await supabase
    .from('budgets')
    .update({ limit_cents: limitCents })
    .eq('id', id)
    .select('id,user_id,category_id,limit_cents')
    .single()
  return unwrap(res) as Budget
}

export async function deleteBudget(id: string): Promise<void> {
  unwrap(await supabase.from('budgets').delete().eq('id', id))
}
