import { supabase } from '@/lib/supabase'
import type { Profile, ProfilePatch } from '@/types'
import { unwrap } from './errors'

const COLUMNS =
  'id,name,currency,initial_balance_cents,monthly_budget_cents,budget_alert_percent,default_payment_method,onboarded,created_at'

export async function getProfile(userId: string): Promise<Profile | null> {
  const res = await supabase.from('profiles').select(COLUMNS).eq('id', userId).maybeSingle()
  return unwrap(res) as Profile | null
}

/** Rede de segurança: cria o perfil se o gatilho do banco ainda não o criou. */
export async function createProfile(userId: string, name: string): Promise<Profile> {
  const res = await supabase
    .from('profiles')
    .upsert({ id: userId, name: name.slice(0, 80) }, { onConflict: 'id', ignoreDuplicates: true })
    .select(COLUMNS)
  const rows = unwrap(res) as Profile[]
  if (rows.length > 0) return rows[0]
  const existing = await getProfile(userId)
  if (!existing) throw new Error('Não foi possível criar seu perfil.')
  return existing
}

export async function updateProfile(userId: string, patch: ProfilePatch): Promise<Profile> {
  const res = await supabase.from('profiles').update(patch).eq('id', userId).select(COLUMNS).single()
  return unwrap(res) as Profile
}
