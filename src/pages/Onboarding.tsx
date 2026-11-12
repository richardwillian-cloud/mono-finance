import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, ArrowRight, Check, Rocket } from 'lucide-react'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { Input, Select } from '@/components/ui/Field'
import { Logo } from '@/components/ui/Logo'
import { MoneyInput } from '@/components/ui/MoneyInput'
import { CURRENCIES, PAYMENT_METHODS, PAYMENT_METHOD_LABELS } from '@/data/constants'
import { profileSchema, type ProfileValues } from '@/schemas'
import { errorText } from '@/services/errors'
import { useDataStore } from '@/stores/data.store'
import { toast } from '@/stores/ui.store'
import { cn } from '@/utils/cn'

const STEPS = [
  { title: 'Vamos nos conhecer', text: 'Como você quer ser chamado e em qual moeda você controla seu dinheiro?' },
  { title: 'Seu ponto de partida', text: 'Quanto você tem hoje, somando contas e dinheiro em mãos? Esse é o seu saldo inicial.' },
  { title: 'Últimos ajustes', text: 'Preferências opcionais. Você pode mudar tudo depois em Configurações.' },
] as const

const STEP_FIELDS: Array<Array<keyof ProfileValues>> = [
  ['name', 'currency'],
  ['initial_balance_cents'],
  ['monthly_budget_cents', 'budget_alert_percent', 'default_payment_method'],
]

export default function Onboarding() {
  const navigate = useNavigate()
  const profile = useDataStore((s) => s.profile)
  const saveProfile = useDataStore((s) => s.saveProfile)
  const [step, setStep] = useState(0)
  const [saving, setSaving] = useState(false)

  const {
    register,
    control,
    handleSubmit,
    trigger,
    watch,
    formState: { errors },
  } = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: profile?.name ?? '',
      currency: profile?.currency ?? 'BRL',
      initial_balance_cents: 0,
      monthly_budget_cents: 0,
      budget_alert_percent: 80,
      default_payment_method: 'pix',
    },
  })
  const currency = watch('currency')
  const name = watch('name')

  async function next() {
    if (await trigger(STEP_FIELDS[step])) setStep((s) => s + 1)
  }

  async function onSubmit(values: ProfileValues) {
    setSaving(true)
    try {
      await saveProfile({
        name: values.name,
        currency: values.currency,
        initial_balance_cents: values.initial_balance_cents,
        monthly_budget_cents: values.monthly_budget_cents > 0 ? values.monthly_budget_cents : null,
        budget_alert_percent: values.budget_alert_percent,
        default_payment_method: values.default_payment_method,
        onboarded: true,
      })
      toast.success(`Tudo pronto, ${values.name.split(' ')[0]}!`, 'Cadastre sua primeira receita ou despesa para começar.')
      navigate('/', { replace: true })
    } catch (err) {
      toast.error('Não foi possível salvar', errorText(err))
    } finally {
      setSaving(false)
    }
  }

  const last = step === STEPS.length - 1

  return (
    <div className="relative grid min-h-dvh place-items-center overflow-hidden px-4 py-10">
      <div aria-hidden className="pointer-events-none absolute -top-40 left-1/2 size-[36rem] -translate-x-1/2 rounded-full bg-brand/15 blur-[130px]" />
      <div className="relative w-full max-w-lg animate-fade-in">
        <div className="mb-8 flex items-center justify-between">
          <Logo />
          <p className="text-sm text-muted">
            Passo {step + 1} de {STEPS.length}
          </p>
        </div>

        <div className="mb-6 flex gap-2" aria-hidden>
          {STEPS.map((_, i) => (
            <div key={i} className={cn('h-1.5 flex-1 rounded-full transition-colors', i <= step ? 'bg-brand' : 'bg-white/10')} />
          ))}
        </div>

        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="surface-card p-6 sm:p-8"
          onKeyDown={(e) => {
            // Enter nos passos 1 e 2 avança em vez de enviar tudo
            if (e.key === 'Enter' && !last && (e.target as HTMLElement).tagName !== 'BUTTON') {
              e.preventDefault()
              void next()
            }
          }}
        >
          <h1 className="text-xl font-semibold tracking-tight">
            {step === 0 && name ? `Olá, ${name.split(' ')[0]}! ` : ''}
            {STEPS[step].title}
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-muted">{STEPS[step].text}</p>

          <div className="mt-7 space-y-5">
            {step === 0 && (
              <>
                <Input label="Seu nome" autoComplete="name" error={errors.name?.message} {...register('name')} />
                <Select
                  label="Moeda"
                  tooltip="É a moeda usada para mostrar todos os valores. Dá para mudar depois, mas os números não são convertidos."
                  error={errors.currency?.message}
                  {...register('currency')}
                >
                  {CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.label}
                    </option>
                  ))}
                </Select>
              </>
            )}

            {step === 1 && (
              <Controller
                control={control}
                name="initial_balance_cents"
                render={({ field }) => (
                  <MoneyInput
                    label="Saldo inicial"
                    tooltip="Seu saldo de hoje. A partir dele, cada receita concluída soma e cada despesa concluída subtrai. Se não souber, deixe em branco (R$ 0,00)."
                    hint="Pode deixar em branco se quiser começar do zero."
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    currency={currency}
                    allowNegative
                    autoFocus
                    error={errors.initial_balance_cents?.message}
                  />
                )}
              />
            )}

            {step === 2 && (
              <>
                <Controller
                  control={control}
                  name="monthly_budget_cents"
                  render={({ field }) => (
                    <MoneyInput
                      label="Meta de gasto por mês"
                      optional
                      tooltip="Quanto você pretende gastar, no máximo, em um mês. Mostramos seu progresso na tela Orçamentos."
                      value={field.value}
                      onChange={field.onChange}
                      onBlur={field.onBlur}
                      currency={currency}
                      error={errors.monthly_budget_cents?.message}
                    />
                  )}
                />
                <Input
                  label="Avisar quando eu chegar a (%) do limite"
                  type="number"
                  inputMode="numeric"
                  min={50}
                  max={100}
                  tooltip="Nos orçamentos, o aviso amarelo aparece quando o gasto chega a essa porcentagem do limite."
                  error={errors.budget_alert_percent?.message}
                  {...register('budget_alert_percent', { valueAsNumber: true })}
                />
                <Select
                  label="Forma de pagamento mais comum"
                  hint="Já vem marcada ao cadastrar uma movimentação."
                  error={errors.default_payment_method?.message}
                  {...register('default_payment_method')}
                >
                  {PAYMENT_METHODS.map((m) => (
                    <option key={m} value={m}>
                      {PAYMENT_METHOD_LABELS[m]}
                    </option>
                  ))}
                </Select>
              </>
            )}
          </div>

          <div className="mt-8 flex items-center justify-between gap-3">
            {step > 0 ? (
              <Button variant="ghost" icon={<ArrowLeft className="size-4" />} onClick={() => setStep((s) => s - 1)}>
                Voltar
              </Button>
            ) : (
              <span />
            )}
            {/* "key" diferente: sem isso o React reaproveita o mesmo <button> e o clique em
                "Continuar" viraria um envio do formulário (pulando o último passo). */}
            {last ? (
              <Button key="finish" type="submit" size="lg" loading={saving} icon={<Rocket className="size-4" />}>
                Começar a usar
              </Button>
            ) : (
              <Button key="next" size="lg" onClick={() => void next()}>
                Continuar <ArrowRight className="size-4" />
              </Button>
            )}
          </div>
        </form>

        <p className="mt-5 flex items-center justify-center gap-1.5 text-xs text-muted">
          <Check className="size-3.5 text-income" /> Seus dados ficam salvos e protegidos na sua conta.
        </p>
      </div>
    </div>
  )
}
