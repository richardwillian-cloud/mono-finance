import { zodResolver } from '@hookform/resolvers/zod'
import { Download, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { CategoryManager } from '@/components/categories/CategoryManager'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader, PageHeader, Segmented } from '@/components/ui/Display'
import { Input, PasswordInput, Select } from '@/components/ui/Field'
import { Modal } from '@/components/ui/Modal'
import { MoneyInput } from '@/components/ui/MoneyInput'
import { CURRENCIES, PAYMENT_METHODS, PAYMENT_METHOD_LABELS } from '@/data/constants'
import {
  changePasswordSchema,
  profileSchema,
  type ChangePasswordValues,
  type ProfileValues,
} from '@/schemas'
import { deleteAccount, type ExportBundle } from '@/services/account.service'
import * as authApi from '@/services/auth.service'
import { errorText } from '@/services/errors'
import { useAuthStore } from '@/stores/auth.store'
import { useDataStore } from '@/stores/data.store'
import { toast } from '@/stores/ui.store'
import type { TransactionType } from '@/types'
import { todayISO } from '@/utils/date'
import { downloadFile } from '@/utils/export'

function ProfileSection() {
  const profile = useDataStore((s) => s.profile)!
  const saveProfile = useDataStore((s) => s.saveProfile)
  const {
    register,
    control,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: profile.name,
      currency: profile.currency,
      initial_balance_cents: profile.initial_balance_cents,
      monthly_budget_cents: profile.monthly_budget_cents ?? 0,
      budget_alert_percent: profile.budget_alert_percent,
      default_payment_method: profile.default_payment_method,
    },
  })
  const currency = watch('currency')
  const currencyChanged = currency !== profile.currency

  async function onSubmit(v: ProfileValues) {
    try {
      const saved = await saveProfile({
        ...v,
        monthly_budget_cents: v.monthly_budget_cents > 0 ? v.monthly_budget_cents : null,
      })
      reset({
        name: saved.name,
        currency: saved.currency,
        initial_balance_cents: saved.initial_balance_cents,
        monthly_budget_cents: saved.monthly_budget_cents ?? 0,
        budget_alert_percent: saved.budget_alert_percent,
        default_payment_method: saved.default_payment_method,
      })
      toast.success('Configurações salvas')
    } catch (err) {
      toast.error('Não foi possível salvar', errorText(err))
    }
  }

  return (
    <Card>
      <CardHeader title="Perfil e preferências" subtitle="Suas informações e como o app deve se comportar" />
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5 p-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <Input label="Nome" autoComplete="name" error={errors.name?.message} {...register('name')} />
          <Select label="Moeda" error={errors.currency?.message} {...register('currency')}>
            {CURRENCIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.label}
              </option>
            ))}
          </Select>
        </div>
        {currencyChanged && (
          <p className="-mt-2 rounded-xl border border-warn/30 bg-warn/10 p-3 text-xs leading-relaxed text-warn">
            Atenção: trocar a moeda só muda o símbolo e a formatação. Os valores já cadastrados NÃO são convertidos.
          </p>
        )}
        <Controller
          control={control}
          name="initial_balance_cents"
          render={({ field }) => (
            <MoneyInput
              label="Saldo inicial"
              tooltip="Ponto de partida do seu saldo. Alterar aqui muda o saldo atual na mesma quantia."
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              currency={currency}
              allowNegative
              error={errors.initial_balance_cents?.message}
            />
          )}
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <Controller
            control={control}
            name="monthly_budget_cents"
            render={({ field }) => (
              <MoneyInput
                label="Meta geral de gasto por mês"
                optional
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                currency={currency}
                error={errors.monthly_budget_cents?.message}
              />
            )}
          />
          <Input
            label="Alertar a partir de (%)"
            type="number"
            inputMode="numeric"
            min={50}
            max={100}
            tooltip="Os orçamentos ficam amarelos quando o gasto chega a essa porcentagem do limite."
            error={errors.budget_alert_percent?.message}
            {...register('budget_alert_percent', { valueAsNumber: true })}
          />
        </div>
        <Select
          label="Forma de pagamento padrão"
          error={errors.default_payment_method?.message}
          {...register('default_payment_method')}
        >
          {PAYMENT_METHODS.map((m) => (
            <option key={m} value={m}>
              {PAYMENT_METHOD_LABELS[m]}
            </option>
          ))}
        </Select>
        <div className="flex justify-end">
          <Button type="submit" loading={isSubmitting} disabled={!isDirty}>
            Salvar alterações
          </Button>
        </div>
      </form>
    </Card>
  )
}

function CategoriesSection() {
  const [type, setType] = useState<TransactionType>('expense')
  return (
    <Card>
      <CardHeader title="Categorias" subtitle="Personalize as categorias de receitas e despesas" />
      <div className="space-y-5 p-5">
        <Segmented
          label="Tipo de categoria"
          value={type}
          onChange={setType}
          options={[
            { value: 'expense', label: 'Despesas' },
            { value: 'income', label: 'Receitas' },
          ]}
        />
        <CategoryManager key={type} type={type} />
      </div>
    </Card>
  )
}

function PasswordSection() {
  const user = useAuthStore((s) => s.user)
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { current: '', password: '', confirm: '' },
  })

  async function onSubmit(v: ChangePasswordValues) {
    try {
      if (!user?.email) throw new Error('Sessão inválida.')
      await authApi.verifyPassword(user.email, v.current)
      await authApi.updatePassword(v.password)
      reset()
      toast.success('Senha alterada')
    } catch (err) {
      toast.error('Não foi possível alterar a senha', errorText(err))
    }
  }

  return (
    <Card>
      <CardHeader title="Alterar senha" subtitle="Por segurança, confirme a senha atual" />
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5 p-5">
        <PasswordInput
          label="Senha atual"
          autoComplete="current-password"
          error={errors.current?.message}
          {...register('current')}
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <PasswordInput
            label="Nova senha"
            autoComplete="new-password"
            hint="Pelo menos 8 caracteres."
            error={errors.password?.message}
            {...register('password')}
          />
          <PasswordInput
            label="Repita a nova senha"
            autoComplete="new-password"
            error={errors.confirm?.message}
            {...register('confirm')}
          />
        </div>
        <div className="flex justify-end">
          <Button type="submit" loading={isSubmitting}>
            Alterar senha
          </Button>
        </div>
      </form>
    </Card>
  )
}

function DataSection() {
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
  const profile = useDataStore((s) => s.profile)
  const categories = useDataStore((s) => s.categories)
  const transactions = useDataStore((s) => s.transactions)
  const recurring = useDataStore((s) => s.recurring)
  const budgets = useDataStore((s) => s.budgets)
  const [open, setOpen] = useState(false)
  const [typed, setTyped] = useState('')
  const [busy, setBusy] = useState(false)

  function exportAll() {
    if (!profile) return
    const bundle: ExportBundle = {
      exported_at: new Date().toISOString(),
      app: 'MONO Finance',
      profile,
      categories,
      transactions,
      recurring_rules: recurring,
      budgets,
    }
    downloadFile(`mono-finance-meus-dados-${todayISO()}.json`, JSON.stringify(bundle, null, 2), 'application/json')
    toast.success('Dados exportados', 'O arquivo contém todos os seus dados (valores em centavos).')
  }

  async function onDelete() {
    setBusy(true)
    try {
      await deleteAccount()
      setOpen(false)
      toast.success('Conta excluída', 'Todos os seus dados foram apagados.')
      navigate('/entrar', { replace: true })
    } catch (err) {
      toast.error('Não foi possível excluir a conta', errorText(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Card>
        <CardHeader title="Seus dados" subtitle="Leve uma cópia ou apague tudo" />
        <div className="space-y-5 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="max-w-md">
              <p className="text-sm font-medium">Exportar meus dados</p>
              <p className="text-xs leading-relaxed text-muted">
                Baixa um arquivo JSON com perfil, categorias, transações, recorrências e orçamentos.
              </p>
            </div>
            <Button variant="secondary" icon={<Download className="size-4" />} onClick={exportAll}>
              Exportar dados
            </Button>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
            <div className="max-w-md">
              <p className="text-sm font-medium text-expense">Excluir minha conta</p>
              <p className="text-xs leading-relaxed text-muted">
                Apaga sua conta e todos os seus dados de forma definitiva. Não dá para desfazer.
              </p>
            </div>
            <Button variant="danger" icon={<Trash2 className="size-4" />} onClick={() => setOpen(true)}>
              Excluir conta
            </Button>
          </div>
        </div>
      </Card>

      <Modal
        open={open}
        onClose={() => !busy && setOpen(false)}
        title="Excluir conta definitivamente?"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)} disabled={busy}>
              Cancelar
            </Button>
            <Button
              variant="danger"
              loading={busy}
              disabled={typed.trim().toLowerCase() !== 'excluir'}
              onClick={() => void onDelete()}
            >
              Excluir tudo
            </Button>
          </>
        }
      >
        <div className="space-y-4 text-sm leading-relaxed text-muted">
          <p>
            Isso apagará a conta <strong className="text-fg">{user?.email}</strong> e todas as suas transações,
            categorias, recorrências e orçamentos. Considere exportar seus dados antes.
          </p>
          <Input
            label='Para confirmar, digite "excluir"'
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            autoComplete="off"
          />
        </div>
      </Modal>
    </>
  )
}

export default function Settings() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title="Configurações" subtitle="Perfil, categorias, segurança e seus dados." />
      <ProfileSection />
      <CategoriesSection />
      <PasswordSection />
      <DataSection />
    </div>
  )
}
