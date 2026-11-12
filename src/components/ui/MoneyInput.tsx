import { useEffect, useId, useState, type ChangeEvent } from 'react'
import type { CurrencyCode } from '@/types'
import { cn } from '@/utils/cn'
import { currencySymbol, digitsToCents, formatDecimal } from '@/utils/money'
import { controlClass, FieldShell } from './Field'

interface MoneyInputProps {
  label?: string
  /** Valor em centavos. */
  value: number
  onChange: (cents: number) => void
  onBlur?: () => void
  currency: CurrencyCode
  error?: string
  hint?: string
  tooltip?: string
  optional?: boolean
  /** Mostra o seletor "positivo / negativo" (ex.: saldo inicial no vermelho). */
  allowNegative?: boolean
  autoFocus?: boolean
  disabled?: boolean
  id?: string
  wrapperClassName?: string
}

/**
 * Campo de dinheiro "estilo caixa": a pessoa digita só os números e o valor vai se
 * formatando sozinho (digitar 1 2 3 4 5 6 → 1.234,56). Trabalha sempre em centavos inteiros.
 */
export function MoneyInput({
  label,
  value,
  onChange,
  onBlur,
  currency,
  error,
  hint,
  tooltip,
  optional,
  allowNegative,
  autoFocus,
  disabled,
  id,
  wrapperClassName,
}: MoneyInputProps) {
  const auto = useId()
  const fid = id ?? auto
  const [negative, setNegative] = useState(value < 0)

  // mantém o sinal sincronizado quando o valor muda por fora (ex.: reset do formulário)
  useEffect(() => {
    if (value < 0) setNegative(true)
    else if (value > 0) setNegative(false)
  }, [value])

  const abs = Math.abs(value)

  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    const cents = digitsToCents(e.target.value)
    onChange(allowNegative && negative ? -cents : cents)
  }

  function setSign(neg: boolean) {
    setNegative(neg)
    onChange(neg ? -abs : abs)
  }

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
      <div className="relative">
        <span
          aria-hidden
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-muted"
        >
          {allowNegative && negative ? '−' : ''}
          {currencySymbol(currency)}
        </span>
        <input
          id={fid}
          inputMode="numeric"
          autoComplete="off"
          autoFocus={autoFocus}
          disabled={disabled}
          placeholder="0,00"
          value={abs === 0 ? '' : formatDecimal(abs)}
          onChange={handleChange}
          onBlur={onBlur}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${fid}-error` : hint ? `${fid}-hint` : undefined}
          className={cn(controlClass(error), 'num pl-[3.4rem] text-base font-medium')}
        />
      </div>
      {allowNegative && (
        <div role="group" aria-label="Sinal do valor" className="mt-1 inline-flex w-fit rounded-lg border border-line-strong p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setSign(false)}
            aria-pressed={!negative}
            className={cn('rounded-md px-3 py-1.5 transition', !negative ? 'bg-income/20 text-income' : 'text-muted hover:text-fg')}
          >
            Positivo
          </button>
          <button
            type="button"
            onClick={() => setSign(true)}
            aria-pressed={negative}
            className={cn('rounded-md px-3 py-1.5 transition', negative ? 'bg-expense/20 text-expense' : 'text-muted hover:text-fg')}
          >
            Negativo (no vermelho)
          </button>
        </div>
      )}
    </FieldShell>
  )
}
