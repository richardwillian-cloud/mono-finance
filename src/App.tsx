import { lazy, Suspense, useEffect } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { ConfirmHost, ToastHost } from '@/components/ui/Feedback'
import { FullScreenLoader } from '@/components/ui/Spinner'
import { AppLayout } from '@/layout/AppLayout'
import { DataGate, PublicOnly, RequireAuth } from '@/layout/guards'
import { isSupabaseConfigured } from '@/lib/supabase'
import Login from '@/pages/Login'
import SetupRequired from '@/pages/SetupRequired'
import { useAuthStore } from '@/stores/auth.store'

// Páginas carregadas sob demanda (lazy loading)
const Register = lazy(() => import('@/pages/Register'))
const ForgotPassword = lazy(() => import('@/pages/ForgotPassword'))
const ResetPassword = lazy(() => import('@/pages/ResetPassword'))
const Onboarding = lazy(() => import('@/pages/Onboarding'))
const Dashboard = lazy(() => import('@/pages/Dashboard'))
const Transactions = lazy(() => import('@/pages/Transactions'))
const TypeModule = lazy(() => import('@/pages/TypeModule'))
const Budgets = lazy(() => import('@/pages/Budgets'))
const Reports = lazy(() => import('@/pages/Reports'))
const Settings = lazy(() => import('@/pages/Settings'))
const NotFound = lazy(() => import('@/pages/NotFound'))

function AuthBootstrap() {
  const init = useAuthStore((s) => s.init)
  useEffect(() => init(), [init])
  return null
}

export default function App() {
  if (!isSupabaseConfigured) return <SetupRequired />

  return (
    <BrowserRouter>
      <AuthBootstrap />
      <Suspense fallback={<FullScreenLoader />}>
        <Routes>
          <Route element={<PublicOnly />}>
            <Route path="/entrar" element={<Login />} />
            <Route path="/cadastro" element={<Register />} />
            <Route path="/recuperar-senha" element={<ForgotPassword />} />
          </Route>

          {/* o link do e-mail abre esta rota já com sessão temporária */}
          <Route path="/redefinir-senha" element={<ResetPassword />} />

          <Route element={<RequireAuth />}>
            <Route element={<DataGate requireOnboarded={false} />}>
              <Route path="/boas-vindas" element={<Onboarding />} />
            </Route>
            <Route element={<DataGate requireOnboarded />}>
              <Route element={<AppLayout />}>
                <Route index element={<Dashboard />} />
                <Route path="/transacoes" element={<Transactions />} />
                <Route path="/receitas" element={<TypeModule type="income" />} />
                <Route path="/despesas" element={<TypeModule type="expense" />} />
                <Route path="/orcamentos" element={<Budgets />} />
                <Route path="/relatorios" element={<Reports />} />
                <Route path="/configuracoes" element={<Settings />} />
              </Route>
            </Route>
          </Route>

          <Route path="/login" element={<Navigate to="/entrar" replace />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
      <ToastHost />
      <ConfirmHost />
    </BrowserRouter>
  )
}
