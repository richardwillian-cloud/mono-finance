import { supabase } from '@/lib/supabase'
import type { ISODate, Transaction, TransactionInput } from '@/types'
import { unwrap } from './errors'

const PAGE = 1000 // limite padrão do PostgREST por requisição

/** Busca TODAS as transações do usuário, paginando de 1000 em 1000 (RLS filtra pelo usuário). */
export async function listTransactions(): Promise<Transaction[]> {
  const all: Transaction[] = []
  for (let from = 0; ; from += PAGE) {
    const res = await supabase
      .from('transactions')
      .select('*')
      .order('date', { ascending: false })
      .order('created_at', { ascending: false })
      .order('id', { ascending: true })
      .range(from, from + PAGE - 1)
    const rows = unwrap(res) as Transaction[]
    all.push(...rows)
    if (rows.length < PAGE) break
  }
  return all
}

export async function createTransaction(input: TransactionInput): Promise<Transaction> {
  const res = await supabase.from('transactions').insert(input).select('*').single()
  return unwrap(res) as Transaction
}

export async function updateTransaction(id: string, input: TransactionInput): Promise<Transaction> {
  const res = await supabase.from('transactions').update(input).eq('id', id).select('*').single()
  return unwrap(res) as Transaction
}

export async function setTransactionStatus(
  id: string,
  status: Transaction['status'],
): Promise<Transaction> {
  const res = await supabase.from('transactions').update({ status }).eq('id', id).select('*').single()
  return unwrap(res) as Transaction
}

export async function deleteTransaction(id: string): Promise<void> {
  unwrap(await supabase.from('transactions').delete().eq('id', id))
}

export interface GeneratedTransaction extends TransactionInput {
  recurring_id: string
}

/**
 * Insere ocorrências geradas por regras recorrentes. A restrição UNIQUE (recurring_id, date)
 * + `ignoreDuplicates` garante que a mesma ocorrência nunca seja criada duas vezes,
 * mesmo com duas abas abertas ao mesmo tempo. Retorna apenas as linhas realmente criadas.
 */
export async function insertGenerated(rows: GeneratedTransaction[]): Promise<Transaction[]> {
  if (rows.length === 0) return []
  const created: Transaction[] = []
  for (let i = 0; i < rows.length; i += 200) {
    const res = await supabase
      .from('transactions')
      .upsert(rows.slice(i, i + 200), { onConflict: 'recurring_id,date', ignoreDuplicates: true })
      .select('*')
    created.push(...(unwrap(res) as Transaction[]))
  }
  return created
}

export type { ISODate }
