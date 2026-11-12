import { DEFAULT_CATEGORIES } from '@/data/constants'
import { supabase } from '@/lib/supabase'
import type { Category, TransactionType } from '@/types'
import { unwrap } from './errors'

export async function listCategories(): Promise<Category[]> {
  const res = await supabase
    .from('categories')
    .select('*')
    .order('name', { ascending: true })
  return unwrap(res) as Category[]
}

export async function createCategory(input: {
  name: string
  type: TransactionType
  color: string
}): Promise<Category> {
  const res = await supabase.from('categories').insert(input).select('*').single()
  return unwrap(res) as Category
}

export async function updateCategory(
  id: string,
  patch: { name?: string; color?: string },
): Promise<Category> {
  const res = await supabase.from('categories').update(patch).eq('id', id).select('*').single()
  return unwrap(res) as Category
}

/**
 * Exclui a categoria. Se ela estiver em uso, os lançamentos e as regras recorrentes
 * são movidos antes para `reassignTo` (o banco bloqueia a exclusão de categoria em uso).
 * Orçamentos da categoria são removidos em cascata.
 */
export async function deleteCategory(id: string, reassignTo?: string): Promise<void> {
  if (reassignTo) {
    unwrap(
      await supabase.from('transactions').update({ category_id: reassignTo }).eq('category_id', id),
    )
    unwrap(
      await supabase.from('recurring_rules').update({ category_id: reassignTo }).eq('category_id', id),
    )
  }
  unwrap(await supabase.from('categories').delete().eq('id', id))
}

/** Usado só quando a conta não tem nenhuma categoria (ex.: gatilho do banco não instalado). */
export async function seedDefaultCategories(): Promise<void> {
  const res = await supabase.from('categories').insert(DEFAULT_CATEGORIES.map((c) => ({ ...c })))
  // Se outra aba já criou as categorias, o índice único recusa — não é um problema.
  if (res.error && res.error.code !== '23505') unwrap(res)
}
