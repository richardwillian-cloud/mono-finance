import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL?.trim()
const key = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim()

/** Só é "true" quando as duas variáveis públicas existem. Sem isso o app mostra a tela de configuração. */
export const isSupabaseConfigured = Boolean(url && key && /^https?:\/\//.test(url))

/**
 * Cliente do Supabase. Usa apenas a chave PÚBLICA (anon/publishable): o isolamento dos dados
 * é garantido pelas políticas RLS do banco (veja supabase/schema.sql), não pelo segredo da chave.
 */
export const supabase = createClient(url ?? 'http://localhost:54321', key ?? 'not-configured', {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
})
