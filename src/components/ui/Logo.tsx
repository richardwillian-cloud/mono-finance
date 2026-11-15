import { cn } from '@/utils/cn'

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={cn('size-7', className)}>
      <rect width="32" height="32" rx="7" fill="#3478F6" />
      <path d="M8.5 23V9.5h2.4l5.1 7 5.1-7h2.4V23h-2.6v-8.2l-4.2 5.7h-1.4l-4.2-5.7V23z" fill="#fff" />
    </svg>
  )
}

export function Logo({ className }: { className?: string }) {
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <LogoMark />
      <span className="text-[1rem] font-semibold tracking-tight text-fg">
        MONO <span className="font-normal text-muted">Finance</span>
      </span>
    </div>
  )
}
