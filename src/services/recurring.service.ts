import { supabase } from '@/lib/supabase'
import type { ISODate, RecurringInput, RecurringRule } from '@/types'
import { unwrap } from './errors'

export async function listRecurring(): Promise<RecurringRule[]> {
  const res = await supabase
    .from('recurring_rules')
    .select('*')
    .order('created_at', { ascending: false })
  return unwrap(res) as RecurringRule[]
}

export async function createRecurring(input: RecurringInput): Promise<RecurringRule> {
  const res = await supabase.from('recurring_rules').insert(input).select('*').single()
  return unwrap(res) as RecurringRule
}

export async function updateRecurring(id: string, input: RecurringInput): Promise<RecurringRule> {
  const res = await supabase.from('recurring_rules').update(input).eq('id', id).select('*').single()
  return unwrap(res) as RecurringRule
}

export async function markGenerated(id: string, until: ISODate): Promise<void> {
  unwrap(await supabase.from('recurring_rules').update({ generated_until: until }).eq('id', id))
}

/** Apaga a regra. Os lançamentos já gerados permanecem (recurring_id vira NULL). */
export async function deleteRecurring(id: string): Promise<void> {
  unwrap(await supabase.from('recurring_rules').delete().eq('id', id))
}
