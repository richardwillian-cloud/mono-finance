import { useEffect } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { ErrorState } from '@/components/ui/Feedback'
import { FullScreenLoader } from '@/components/ui/Spinner'
import { useAuthStore } from '@/stores/auth.store'
import { useDataStore } from '@/stores/data.store'

/** Só deixa passar quem está logado. */
export function RequireAuth() {
  const initializing = useAuthStore((s) => s.initializing)
  const user = useAuthStore((s) => s.user)
  const location = useLocation()

  if (initializing) return <FullScreenLoader label="Verificando sua sessão…" />
  if (!user) return <Navigate to="/entrar" replace state={{ from: location.pathname }} />
  return <Outlet />
}

/** Páginas de login/cadastro: quem já está logado vai direto para o app. */
export function PublicOnly() {
  const initializing = useAuthStore((s) => s.initializing)
  const user = useAuthStore((s) => s.user)
  if (initializing) return <FullScreenLoader />
  if (user) return <Navigate to="/" replace />
  return <Outlet />
}

/** Carrega os dados da pessoa e garante que a configuração inicial foi feita. */
export function DataGate({ requireOnboarded }: { requireOnboarded: boolean }) {
  const user = useAuthStore((s) => s.user)
  const status = useDataStore((s) => s.status)
  const error = useDataStore((s) => s.error)
  const profile = useDataStore((s) => s.profile)
  const load = useDataStore((s) => s.load)

  useEffect(() => {
    if (user) void load(user)
  }, [user, load])

  if (!user) return null
  if (status === 'error') {
    return (
      <div className="grid min-h-dvh place-items-center bg-base">
        <ErrorState
          message={error ?? 'Tente novamente em instantes.'}
          onRetry={() => {
            useDataStore.getState().reset()
            void load(user)
          }}
        />
      </div>
    )
  }
  if (status !== 'ready' || !profile) return <FullScreenLoader label="Carregando seus dados…" />

  if (requireOnboarded && !profile.onboarded) return <Navigate to="/boas-vindas" replace />
  if (!requireOnboarded && profile.onboarded) return <Navigate to="/" replace />
  return <Outlet />
}
