import type { ReactNode } from 'react'
import { Logo } from '@/components/ui/Logo'

const YEAR = new Date().getFullYear()

export function AuthLayout({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-4 py-10 sm:px-8">
      <div className="w-full max-w-[26rem]">
        <Logo className="mb-10" />
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1.5 text-sm leading-relaxed text-muted">{subtitle}</p>}
        <div className="mt-8">{children}</div>
      </div>
      <p className="mt-10 text-xs text-muted">© {YEAR} MONO Finance</p>
    </div>
  )
}

export function FormAlert({ message }: { message: string | null }) {
  if (!message) return null
  return (
    <div role="alert" className="mb-5 rounded-lg border border-expense/40 px-4 py-3 text-sm text-expense">
      {message}
    </div>
  )
}
