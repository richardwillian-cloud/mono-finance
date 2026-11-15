import { Info } from 'lucide-react'
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { cn } from '@/utils/cn'

/**
 * Ícone "i" com explicação ao passar o mouse, focar (teclado) ou tocar.
 * O balão usa posição fixa calculada na hora e limitada à tela: nunca corta em celulares
 * e, quando fechado, não existe no DOM (não gera rolagem horizontal).
 */
export function Hint({ text, className }: { text: string; className?: string }) {
  const id = useId()
  const btnRef = useRef<HTMLButtonElement>(null)
  const [pos, setPos] = useState<{ left: number; top: number; below: boolean; width: number } | null>(null)

  const close = useCallback(() => setPos(null), [])

  function open() {
    const el = btnRef.current
    if (!el) return
    const r = el.getBoundingClientRect()
    const vw = document.documentElement.clientWidth
    const width = Math.min(256, vw - 16)
    const left = Math.max(8, Math.min(r.left + r.width / 2 - width / 2, vw - width - 8))
    const below = r.top < 110 // sem espaço em cima: mostra embaixo
    setPos({ left, top: below ? r.bottom + 8 : r.top - 8, below, width })
  }

  useEffect(() => {
    if (!pos) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close()
    window.addEventListener('keydown', onKey)
    window.addEventListener('scroll', close, true)
    window.addEventListener('resize', close)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('scroll', close, true)
      window.removeEventListener('resize', close)
    }
  }, [pos, close])

  return (
    <span className={cn('relative inline-flex align-middle', className)}>
      <button
        ref={btnRef}
        type="button"
        aria-label="Mais informações"
        aria-describedby={pos ? id : undefined}
        aria-expanded={pos !== null}
        onMouseEnter={open}
        onMouseLeave={close}
        onFocus={open}
        onBlur={close}
        onClick={() => (pos ? close() : open())}
        className="inline-flex size-5 items-center justify-center rounded-full text-muted hover:text-fg"
      >
        <Info className="size-3.5" />
      </button>
      {pos && (
        <span
          id={id}
          role="tooltip"
          style={{
            left: pos.left,
            top: pos.top,
            width: pos.width,
            transform: pos.below ? undefined : 'translateY(-100%)',
          }}
          className="pointer-events-none fixed z-[300] rounded-lg border border-line-strong bg-elevated px-3 py-2 text-xs font-normal leading-relaxed text-fg shadow-pop"
        >
          {text}
        </span>
      )}
    </span>
  )
}

interface FieldShellProps {
  label?: string
  htmlFor: string
  error?: string
  hint?: string
  tooltip?: string
  optional?: boolean
  children: ReactNode
  className?: string
}

export function FieldShell({
  label,
  htmlFor,
  error,
  hint,
  tooltip,
  optional,
  children,
  className,
}: FieldShellProps) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {label && (
        <label htmlFor={htmlFor} className="flex items-center gap-1 text-sm font-medium text-fg">
          {label}
          {optional && <span className="font-normal text-muted">(opcional)</span>}
          {tooltip && <Hint text={tooltip} />}
        </label>
      )}
      {children}
      {error ? (
        <p id={`${htmlFor}-error`} role="alert" className="text-xs text-expense">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${htmlFor}-hint`} className="text-xs text-muted">
            {hint}
          </p>
        )
      )}
    </div>
  )
}

export const controlClass = (error?: string) =>
  cn(
    'h-11 w-full rounded-lg border bg-base px-3.5 text-sm text-fg placeholder:text-muted/70 transition-colors',
    'focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand disabled:opacity-50',
    error ? 'border-expense/60' : 'border-line-strong hover:border-white/25',
  )

interface BaseProps {
  label?: string
  error?: string
  hint?: string
  tooltip?: string
  optional?: boolean
  wrapperClassName?: string
}

export function Input({
  label,
  error,
  hint,
  tooltip,
  optional,
  wrapperClassName,
  className,
  id,
  ...rest
}: BaseProps & InputHTMLAttributes<HTMLInputElement>) {
  const auto = useId()
  const fid = id ?? auto
  return (
    <FieldShell
      label={label}
      htmlFor={fid}
      error={error}
      hint={hint}
      tooltip={tooltip}
      optional={optional}
      className={wrapperClassName}
    >
      <input
        id={fid}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${fid}-error` : hint ? `${fid}-hint` : undefined}
        className={cn(controlClass(error), className)}
        {...rest}
      />
    </FieldShell>
  )
}

export function PasswordInput(props: BaseProps & InputHTMLAttributes<HTMLInputElement>) {
  const [visible, setVisible] = useState(false)
  const { label, error, hint, tooltip, wrapperClassName, className, id, ...rest } = props
  const auto = useId()
  const fid = id ?? auto
  return (
    <FieldShell
      label={label}
      htmlFor={fid}
      error={error}
      hint={hint}
      tooltip={tooltip}
      className={wrapperClassName}
    >
      <div className="relative">
        <input
          id={fid}
          type={visible ? 'text' : 'password'}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${fid}-error` : hint ? `${fid}-hint` : undefined}
          className={cn(controlClass(error), 'pr-11', className)}
          {...rest}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Ocultar senha' : 'Mostrar senha'}
          className="absolute right-1.5 top-1/2 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted hover:text-fg"
        >
          {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>
    </FieldShell>
  )
}

export function Select({
  label,
  error,
  hint,
  tooltip,
  optional,
  wrapperClassName,
  className,
  id,
  children,
  ...rest
}: BaseProps & SelectHTMLAttributes<HTMLSelectElement>) {
  const auto = useId()
  const fid = id ?? auto
  return (
    <FieldShell
      label={label}
      htmlFor={fid}
      error={error}
      hint={hint}
      tooltip={tooltip}
      optional={optional}
      className={wrapperClassName}
    >
      <select
        id={fid}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${fid}-error` : hint ? `${fid}-hint` : undefined}
        className={cn(controlClass(error), 'appearance-none bg-[length:1rem] bg-[right_0.85rem_center] bg-no-repeat pr-10', className)}
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%238995A8' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
        }}
        {...rest}
      >
        {children}
      </select>
    </FieldShell>
  )
}

export function Textarea({
  label,
  error,
  hint,
  tooltip,
  optional,
  wrapperClassName,
  className,
  id,
  ...rest
}: BaseProps & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const auto = useId()
  const fid = id ?? auto
  return (
    <FieldShell
      label={label}
      htmlFor={fid}
      error={error}
      hint={hint}
      tooltip={tooltip}
      optional={optional}
      className={wrapperClassName}
    >
      <textarea
        id={fid}
        rows={3}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${fid}-error` : hint ? `${fid}-hint` : undefined}
        className={cn(controlClass(error), 'h-auto resize-none py-2.5', className)}
        {...rest}
      />
    </FieldShell>
  )
}
