import { supabase } from '@/lib/supabase'
import { toError } from './errors'

const origin = () => window.location.origin

export async function signIn(email: string, password: string): Promise<void> {
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) throw toError(error)
}

/** Retorna true se a sessão já foi aberta (projeto sem confirmação de e-mail). */
export async function signUp(name: string, email: string, password: string): Promise<boolean> {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { name }, emailRedirectTo: origin() },
  })
  if (error) throw toError(error)
  // E-mail já cadastrado: o Supabase devolve um usuário "falso" sem identidades (proteção contra enumeração).
  if (data.user && data.user.identities && data.user.identities.length === 0) {
    throw toError({ message: 'User already registered' })
  }
  return Boolean(data.session)
}

export async function signOut(): Promise<void> {
  const { error } = await supabase.auth.signOut()
  if (error) throw toError(error)
}

export async function requestPasswordReset(email: string): Promise<void> {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin()}/redefinir-senha`,
  })
  if (error) throw toError(error)
}

export async function updatePassword(password: string): Promise<void> {
  const { error } = await supabase.auth.updateUser({ password })
  if (error) throw toError(error)
}

/** Confere a senha atual (re-autenticação) antes de permitir a troca. */
export async function verifyPassword(email: string, password: string): Promise<void> {
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) {
    const msg = error.message.toLowerCase().includes('invalid login credentials')
      ? 'A senha atual está incorreta.'
      : undefined
    throw msg ? Object.assign(new Error(msg), { name: 'FriendlyError' }) : toError(error)
  }
}
