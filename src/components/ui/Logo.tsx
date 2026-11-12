import { cn } from '@/utils/cn'

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={cn('size-8', className)}>
      <defs>
        <linearGradient id="mono-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5B97FF" />
          <stop offset="1" stopColor="#2F62D9" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill="url(#mono-g)" />
      <path d="M8.5 23V9.5h2.4l5.1 7 5.1-7h2.4V23h-2.6v-8.2l-4.2 5.7h-1.4l-4.2-5.7V23z" fill="#fff" />
    </svg>
  )
}

export function Logo({ className }: { className?: string }) {
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <LogoMark />
      <div className="leading-none">
        <span className="block text-[1.05rem] font-semibold tracking-[0.14em]">MONO</span>
        <span className="mt-1 block text-[0.65rem] uppercase tracking-[0.28em] text-muted">Finance</span>
      </div>
    </div>
  )
}
