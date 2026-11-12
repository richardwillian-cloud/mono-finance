import {
  ArrowLeftRight,
  BarChart3,
  LayoutDashboard,
  LogOut,
  Menu,
  PiggyBank,
  Plus,
  Settings,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Button, IconButton } from '@/components/ui/Button'
import { Logo } from '@/components/ui/Logo'
import { TransactionDetail } from '@/components/transactions/TransactionDetail'
import { TransactionEditor } from '@/components/transactions/TransactionEditor'
import * as authApi from '@/services/auth.service'
import { errorText } from '@/services/errors'
import { useAuthStore } from '@/stores/auth.store'
import { useDataStore } from '@/stores/data.store'
import { useEditorStore } from '@/stores/editor.store'
import { toast } from '@/stores/ui.store'
import { cn } from '@/utils/cn'

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/transacoes', label: 'Transações', icon: ArrowLeftRight },
  { to: '/receitas', label: 'Receitas', icon: TrendingUp },
  { to: '/despesas', label: 'Despesas', icon: TrendingDown },
  { to: '/orcamentos', label: 'Orçamentos', icon: PiggyBank },
  { to: '/relatorios', label: 'Relatórios', icon: BarChart3 },
  { to: '/configuracoes', label: 'Configurações', icon: Settings },
] as const

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const navigate = useNavigate()
  const openNew = useEditorStore((s) => s.openNew)
  const user = useAuthStore((s) => s.user)
  const name = useDataStore((s) => s.profile?.name)
  const [leaving, setLeaving] = useState(false)

  async function logout() {
    setLeaving(true)
    try {
      await authApi.signOut()
      navigate('/entrar', { replace: true })
    } catch (err) {
      toast.error('Não foi possível sair', errorText(err))
    } finally {
      setLeaving(false)
    }
  }

  return (
    <div className="flex h-full flex-col gap-6 p-4">
      <div className="px-2 pt-2">
        <Logo />
      </div>

      <Button
        icon={<Plus className="size-4" />}
        fullWidth
        onClick={() => {
          onNavigate?.()
          openNew()
        }}
      >
        Nova transação
      </Button>

      <nav aria-label="Menu principal" className="flex flex-1 flex-col gap-1">
        {NAV.map(({ to, label, icon: Icon, ...rest }) => (
          <NavLink
            key={to}
            to={to}
            end={'end' in rest}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'group relative flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition',
                isActive ? 'bg-brand/14 text-fg' : 'text-muted hover:bg-white/5 hover:text-fg',
              )
            }
          >
            {({ isActive }) => (
              <>
                {isActive && <span aria-hidden className="absolute -left-4 h-5 w-1 rounded-r-full bg-brand" />}
                <Icon className={cn('size-[1.15rem]', isActive && 'text-brand')} />
                {label}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="rounded-xl border border-line bg-base/50 p-3">
        <div className="flex items-center gap-3">
          <div
            aria-hidden
            className="grid size-9 shrink-0 place-items-center rounded-full bg-brand/20 text-sm font-semibold text-brand"
          >
            {(name ?? user?.email ?? '?').charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{name || 'Minha conta'}</p>
            <p className="truncate text-xs text-muted">{user?.email}</p>
          </div>
          <IconButton label="Sair da conta" onClick={logout} disabled={leaving} className="-mr-1 size-9">
            <LogOut className="size-4" />
          </IconButton>
        </div>
      </div>
    </div>
  )
}

function MobileDrawer({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])
  return (
    <dialog
      ref={ref}
      aria-label="Menu"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose()
      }}
      className="drawer fixed left-0 top-0 m-0 h-dvh max-h-none w-72 max-w-[85vw] bg-transparent p-0 text-fg backdrop:bg-transparent lg:hidden"
    >
      <div className="relative h-full border-r border-line-strong bg-surface">
        <IconButton label="Fechar menu" onClick={onClose} className="absolute right-2 top-2 z-10">
          <X className="size-5" />
        </IconButton>
        {open && children}
      </div>
    </dialog>
  )
}

export function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false)
  const openNew = useEditorStore((s) => s.openNew)
  const { pathname } = useLocation()
  const mainRef = useRef<HTMLElement>(null)

  // volta ao topo e move o foco para o conteúdo ao trocar de página
  useEffect(() => {
    window.scrollTo({ top: 0 })
    mainRef.current?.focus({ preventScroll: true })
  }, [pathname])

  return (
    <div className="min-h-dvh lg:pl-64">
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[200] focus:rounded-lg focus:bg-brand focus:px-4 focus:py-2 focus:text-white"
      >
        Pular para o conteúdo
      </a>

      {/* Sidebar (desktop) */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-line bg-surface lg:block">
        <SidebarContent />
      </aside>

      {/* Barra superior (celular/tablet) */}
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-line bg-base/85 px-3 backdrop-blur lg:hidden">
        <IconButton label="Abrir menu" onClick={() => setMenuOpen(true)}>
          <Menu className="size-5" />
        </IconButton>
        <Logo className="scale-90" />
        <IconButton label="Nova transação" onClick={() => openNew()} className="text-brand">
          <Plus className="size-5" />
        </IconButton>
      </header>

      <MobileDrawer open={menuOpen} onClose={() => setMenuOpen(false)}>
        <SidebarContent onNavigate={() => setMenuOpen(false)} />
      </MobileDrawer>

      <main
        id="conteudo"
        ref={mainRef}
        tabIndex={-1}
        className="mx-auto w-full max-w-[1280px] px-4 pb-28 pt-6 outline-none sm:px-6 lg:px-8 lg:pb-12 lg:pt-8"
      >
        <div key={pathname} className="animate-fade-in">
          <Outlet />
        </div>
      </main>

      {/* Botão flutuante (celular) */}
      <button
        type="button"
        onClick={() => openNew()}
        aria-label="Nova transação"
        className="fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-5 z-20 grid size-14 place-items-center rounded-full bg-brand text-white shadow-[0_12px_30px_-8px_rgb(52_120_246_/_0.8)] transition active:scale-95 lg:hidden"
      >
        <Plus className="size-6" />
      </button>

      <TransactionEditor />
      <TransactionDetail />
    </div>
  )
}
