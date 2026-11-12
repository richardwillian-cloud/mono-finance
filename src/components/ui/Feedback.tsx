import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useConfirmStore, useToastStore } from '@/stores/ui.store'
import { cn } from '@/utils/cn'
import { Button } from './Button'
import { Modal } from './Modal'

const toastStyle = {
  success: { icon: CheckCircle2, color: 'text-income' },
  error: { icon: AlertCircle, color: 'text-expense' },
  info: { icon: Info, color: 'text-brand' },
} as const

export function ToastHost() {
  const toasts = useToastStore((s) => s.toasts)
  const dismiss = useToastStore((s) => s.dismiss)
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-0 z-[100] flex flex-col items-center gap-2 p-3 sm:inset-x-auto sm:bottom-0 sm:right-0 sm:top-auto sm:items-end sm:p-5"
    >
      {toasts.map((t) => {
        const { icon: Icon, color } = toastStyle[t.kind]
        return (
          <div
            key={t.id}
            role={t.kind === 'error' ? 'alert' : 'status'}
            className="pointer-events-auto flex w-full max-w-sm animate-pop-in items-start gap-3 rounded-xl border border-line-strong bg-elevated p-3.5 shadow-pop"
          >
            <Icon className={cn('mt-0.5 size-5 shrink-0', color)} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">{t.title}</p>
              {t.message && <p className="mt-0.5 text-xs leading-relaxed text-muted">{t.message}</p>}
            </div>
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              aria-label="Fechar aviso"
              className="text-muted hover:text-fg"
            >
              <X className="size-4" />
            </button>
          </div>
        )
      })}
    </div>
  )
}

/** Caixa "Tem certeza?" global — usada via confirmAction(). */
export function ConfirmHost() {
  const options = useConfirmStore((s) => s.options)
  const answer = useConfirmStore((s) => s.answer)
  return (
    <Modal
      open={options !== null}
      onClose={() => answer(false)}
      title={options?.title ?? ''}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={() => answer(false)}>
            {options?.cancelLabel ?? 'Cancelar'}
          </Button>
          <Button variant={options?.danger ? 'danger' : 'primary'} onClick={() => answer(true)}>
            {options?.confirmLabel ?? 'Confirmar'}
          </Button>
        </>
      }
    >
      {options?.description && <p className="text-sm leading-relaxed text-muted">{options.description}</p>}
    </Modal>
  )
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon: ReactNode
  title: string
  description?: string
  action?: ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex flex-col items-center px-6 py-12 text-center', className)}>
      <div className="mb-4 grid size-14 place-items-center rounded-2xl border border-line-strong bg-elevated text-brand">
        {icon}
      </div>
      <h3 className="text-base font-semibold">{title}</h3>
      {description && <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const [busy, setBusy] = useState(false)
  return (
    <div role="alert" className="flex flex-col items-center px-6 py-12 text-center">
      <div className="mb-4 grid size-14 place-items-center rounded-2xl border border-expense/30 bg-expense/10 text-expense">
        <AlertCircle className="size-6" />
      </div>
      <h3 className="text-base font-semibold">Não foi possível carregar</h3>
      <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-muted">{message}</p>
      {onRetry && (
        <Button
          className="mt-5"
          loading={busy}
          onClick={() => {
            setBusy(true)
            onRetry()
            setTimeout(() => setBusy(false), 800)
          }}
        >
          Tentar de novo
        </Button>
      )}
    </div>
  )
}
