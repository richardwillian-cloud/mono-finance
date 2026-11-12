import { Loader2 } from 'lucide-react'
import { cn } from '@/utils/cn'

export function Spinner({ className }: { className?: string }) {
  return <Loader2 aria-hidden className={cn('size-5 animate-spin', className)} />
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn('animate-pulse rounded-lg bg-white/[0.06]', className)} />
}

export function FullScreenLoader({ label = 'Carregando…' }: { label?: string }) {
  return (
    <div role="status" className="grid min-h-dvh place-items-center bg-base">
      <div className="flex flex-col items-center gap-3 text-muted">
        <Spinner className="size-7 text-brand" />
        <span className="text-sm">{label}</span>
      </div>
    </div>
  )
}
