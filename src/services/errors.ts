interface ErrorLike {
  message?: string
  code?: string
  status?: number
  name?: string
}

/** Traduz erros técnicos (Postgres, PostgREST, Auth, rede) para mensagens claras em português. */
export function friendlyMessage(err: unknown): string {
  const e = (typeof err === 'object' && err !== null ? err : {}) as ErrorLike
  const msg = (e.message ?? (typeof err === 'string' ? err : '')).toLowerCase()

  // Rede
  if (msg.includes('failed to fetch') || msg.includes('networkerror') || msg.includes('load failed')) {
    return 'Não foi possível conectar. Verifique sua internet e tente novamente.'
  }

  // Autenticação
  if (msg.includes('invalid login credentials')) return 'E-mail ou senha incorretos.'
  if (msg.includes('email not confirmed')) return 'Confirme seu e-mail pelo link que enviamos antes de entrar.'
  if (msg.includes('user already registered') || msg.includes('already been registered')) {
    return 'Já existe uma conta com esse e-mail. Tente entrar ou recuperar a senha.'
  }
  if (msg.includes('rate limit') || msg.includes('too many requests') || e.status === 429) {
    return 'Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente de novo.'
  }
  if (msg.includes('password should be') || msg.includes('weak password')) {
    return 'Essa senha é fraca demais. Use pelo menos 8 caracteres, misturando letras e números.'
  }
  if (msg.includes('same password') || msg.includes('different from the old')) {
    return 'A nova senha precisa ser diferente da atual.'
  }
  if (msg.includes('jwt expired') || msg.includes('invalid jwt') || msg.includes('not authenticated')) {
    return 'Sua sessão expirou. Entre novamente para continuar.'
  }
  if (msg.includes('signups not allowed') || msg.includes('signup is disabled')) {
    return 'O cadastro de novos usuários está desativado neste projeto.'
  }

  // Banco de dados
  switch (e.code) {
    case '23505':
      return 'Já existe um registro com esses dados.'
    case '23503':
      return 'Esse item está em uso ou não existe mais.'
    case '23514':
      return e.message && /[áàãâéêíóôõúç]/i.test(e.message)
        ? e.message
        : 'Alguns dados são inválidos. Confira os campos e tente novamente.'
    case '42501':
      return 'Você não tem permissão para fazer isso.'
    case '42P01':
      return 'O banco de dados ainda não foi configurado. Execute o arquivo supabase/schema.sql no seu projeto.'
    case 'PGRST301':
      return 'Sua sessão expirou. Entre novamente para continuar.'
  }

  return 'Algo deu errado. Tente novamente em instantes.'
}

export function toError(err: unknown): Error {
  return err instanceof Error && err.name === 'FriendlyError' ? err : friendly(err)
}

function friendly(err: unknown): Error {
  const out = new Error(friendlyMessage(err))
  out.name = 'FriendlyError'
  return out
}

/** Extrai o texto para mostrar ao usuário a partir de qualquer erro capturado. */
export function errorText(err: unknown): string {
  if (err instanceof Error && err.name === 'FriendlyError') return err.message
  return friendlyMessage(err)
}

/** Resolve a resposta do Supabase: lança erro amigável se houver `error`, senão devolve os dados. */
export function unwrap<T>(res: { data: T | null; error: unknown }): T {
  if (res.error) throw friendly(res.error)
  return res.data as T
}
