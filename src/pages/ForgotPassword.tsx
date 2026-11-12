import { zodResolver } from '@hookform/resolvers/zod'
import { MailCheck } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Field'
import { AuthLayout, FormAlert } from '@/layout/AuthLayout'
import { forgotSchema, type ForgotValues } from '@/schemas'
import * as authApi from '@/services/auth.service'
import { errorText } from '@/services/errors'

export default function ForgotPassword() {
  const [error, setError] = useState<string | null>(null)
  const [sentTo, setSentTo] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotValues>({ resolver: zodResolver(forgotSchema), defaultValues: { email: '' } })

  async function onSubmit({ email }: ForgotValues) {
    setError(null)
    try {
      await authApi.requestPasswordReset(email)
      setSentTo(email)
    } catch (err) {
      setError(errorText(err))
    }
  }

  if (sentTo) {
    return (
      <AuthLayout title="Verifique seu e-mail">
        <div className="rounded-2xl border border-line-strong bg-surface p-6 text-center">
          <div className="mx-auto mb-4 grid size-14 place-items-center rounded-2xl bg-brand/15 text-brand">
            <MailCheck className="size-7" />
          </div>
          <p className="text-sm leading-relaxed text-muted">
            Se existir uma conta com <strong className="text-fg">{sentTo}</strong>, enviamos um link para criar uma
            nova senha. O link expira em pouco tempo; confira também a caixa de spam.
          </p>
          <Link to="/entrar" className="mt-6 inline-block text-sm font-medium text-brand hover:underline">
            Voltar para o login
          </Link>
        </div>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout title="Recuperar senha" subtitle="Informe o e-mail da sua conta e enviaremos um link para criar uma nova senha.">
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        <FormAlert message={error} />
        <Input
          label="E-mail"
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="voce@exemplo.com"
          error={errors.email?.message}
          {...register('email')}
        />
        <Button type="submit" size="lg" fullWidth loading={isSubmitting}>
          Enviar link
        </Button>
      </form>
      <p className="mt-8 text-center text-sm text-muted">
        <Link to="/entrar" className="font-medium text-brand hover:underline">
          Voltar para o login
        </Link>
      </p>
    </AuthLayout>
  )
}
