import { BarChart3, PiggyBank, ShieldCheck } from 'lucide-react'
import type { ReactNode } from 'react'
import { Logo } from '@/components/ui/Logo'

const YEAR = new Date().getFullYear()

const perks = [
  { icon: BarChart3, title: 'Tudo no mesmo lugar', text: 'Receitas, despesas e saldo atualizados a cada lançamento.' },
  { icon: PiggyBank, title: 'Orçamentos que avisam', text: 'Defina limites por categoria e receba alertas antes de estourar.' },
  { icon: ShieldCheck, title: 'Seus dados são só seus', text: 'Cada conta é isolada. Ninguém além de você enxerga seus números.' },
]

export function AuthLayout({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden border-r border-line bg-surface lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div
          aria-hidden
          className="pointer-events-none absolute -left-24 -top-24 size-[28rem] rounded-full bg-brand/20 blur-[110px]"
        />
        <Logo className="relative" />
        <div className="relative max-w-md">
          <h2 className="text-3xl font-semibold leading-tight tracking-tight">
            Clareza para as suas finanças, do primeiro ao último centavo.
          </h2>
          <ul className="mt-10 space-y-6">
            {perks.map(({ icon: Icon, title: t, text }) => (
              <li key={t} className="flex gap-4">
                <div className="grid size-10 shrink-0 place-items-center rounded-xl border border-line-strong bg-elevated text-brand">
                  <Icon className="size-5" />
                </div>
                <div>
                  <p className="font-medium">{t}</p>
                  <p className="mt-0.5 text-sm leading-relaxed text-muted">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-muted">© {YEAR} MONO Finance</p>
      </aside>

      <main className="flex items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-[26rem] animate-fade-in">
          <Logo className="mb-10 lg:hidden" />
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          {subtitle && <p className="mt-1.5 text-sm leading-relaxed text-muted">{subtitle}</p>}
          <div className="mt-8">{children}</div>
        </div>
      </main>
    </div>
  )
}

export function FormAlert({ message }: { message: string | null }) {
  if (!message) return null
  return (
    <div role="alert" className="mb-5 rounded-xl border border-expense/30 bg-expense/10 px-4 py-3 text-sm text-expense">
      {message}
    </div>
  )
}
