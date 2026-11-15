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
  { to: '/', label: 'Visão geral', icon: LayoutDashboard, end: true },
  { to: '/transacoes', label: 'Transações', icon: ArrowLeftRight },
  { to: '/receitas', label: 'Receitas', icon: TrendingUp },
  { to: '/despesas', label: 'Despesas', icon: TrendingDown },
  { to: '/orcamentos', label: 'Orçamentos', icon: PiggyBank },
  { to: '/relatorios', label: 'Relatórios', icon: BarChart3 },
  { to: '/configuracoes', label: 'Configurações', icon: Settings },
] as const

const bottomItem = 'flex h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium'

function BottomLink({
  to,
  label,
  icon: Icon,
  end,
}: {
  to: string
  label: string
  icon: typeof Menu
  end?: boolean
}) {
  return (
    <NavLink to={to} end={end} className={({ isActive }) => cn(bottomItem, isActive ? 'text-fg' : 'text-muted')}>
      <Icon className="size-5" />
      {label}
    </NavLink>
  )
}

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
                'flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition',
                isActive ? 'bg-elevated text-fg' : 'text-muted hover:bg-white/5 hover:text-fg',
              )
            }
          >
            {() => (
              <>
                <Icon className="size-[1.15rem]" />
                {label}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="rounded-lg border border-line p-3">
        <div className="flex items-center gap-3">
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
      <header className="sticky top-0 z-20 flex h-14 items-center border-b border-line bg-base px-4 lg:hidden">
        <Logo className="scale-90" />
      </header>

      <MobileDrawer open={menuOpen} onClose={() => setMenuOpen(false)}>
        <SidebarContent onNavigate={() => setMenuOpen(false)} />
      </MobileDrawer>

      <main
        id="conteudo"
        ref={mainRef}
        tabIndex={-1}
        className="mx-auto w-full max-w-[1280px] px-4 pb-24 pt-6 outline-none sm:px-6 lg:px-8 lg:pb-12 lg:pt-8"
      >
        <div key={pathname} className="animate-fade-in">
          <Outlet />
        </div>
      </main>

      {/* Navegação inferior (celular/tablet) */}
      <nav
        aria-label="Navegação rápida"
        className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <BottomLink to="/" label="Início" icon={LayoutDashboard} end />
        <BottomLink to="/transacoes" label="Transações" icon={ArrowLeftRight} />
        <button type="button" onClick={() => openNew()} className={cn(bottomItem, 'text-brand')}>
          <Plus className="size-5" />
          Nova
        </button>
        <BottomLink to="/orcamentos" label="Orçamentos" icon={PiggyBank} />
        <button type="button" onClick={() => setMenuOpen(true)} className={cn(bottomItem, 'text-muted')}>
          <Menu className="size-5" />
          Menu
        </button>
      </nav>

      <TransactionEditor />
      <TransactionDetail />
    </div>
  )
}
