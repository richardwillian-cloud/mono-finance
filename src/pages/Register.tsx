import { zodResolver } from '@hookform/resolvers/zod'
import { MailCheck } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { Input, PasswordInput } from '@/components/ui/Field'
import { AuthLayout, FormAlert } from '@/layout/AuthLayout'
import { registerSchema, type RegisterValues } from '@/schemas'
import * as authApi from '@/services/auth.service'
import { errorText } from '@/services/errors'

export default function Register() {
  const navigate = useNavigate()
  const [error, setError] = useState<string | null>(null)
  const [pendingEmail, setPendingEmail] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: '', email: '', password: '', confirm: '' },
  })

  async function onSubmit(values: RegisterValues) {
    setError(null)
    try {
      const hasSession = await authApi.signUp(values.name, values.email, values.password)
      if (hasSession) navigate('/boas-vindas', { replace: true })
      else setPendingEmail(values.email)
    } catch (err) {
      setError(errorText(err))
    }
  }

  if (pendingEmail) {
    return (
      <AuthLayout title="Confirme seu e-mail">
        <div className="rounded-2xl border border-line-strong bg-surface p-6 text-center">
          <div className="mx-auto mb-4 grid size-14 place-items-center rounded-2xl bg-brand/15 text-brand">
            <MailCheck className="size-7" />
          </div>
          <p className="text-sm leading-relaxed text-muted">
            Enviamos um link de confirmação para <strong className="text-fg">{pendingEmail}</strong>. Abra o e-mail,
            clique no link e depois entre na sua conta. Se não encontrar, olhe também a caixa de spam.
          </p>
          <Button className="mt-6" fullWidth onClick={() => navigate('/entrar')}>
            Ir para o login
          </Button>
        </div>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout title="Crie sua conta" subtitle="Leva menos de um minuto. Você começa a usar logo em seguida.">
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        <FormAlert message={error} />
        <Input
          label="Como podemos te chamar?"
          autoComplete="name"
          placeholder="Seu nome"
          error={errors.name?.message}
          {...register('name')}
        />
        <Input
          label="E-mail"
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="voce@exemplo.com"
          error={errors.email?.message}
          {...register('email')}
        />
        <PasswordInput
          label="Senha"
          autoComplete="new-password"
          placeholder="Mínimo de 8 caracteres"
          hint="Use pelo menos 8 caracteres."
          error={errors.password?.message}
          {...register('password')}
        />
        <PasswordInput
          label="Repita a senha"
          autoComplete="new-password"
          placeholder="Digite a senha de novo"
          error={errors.confirm?.message}
          {...register('confirm')}
        />
        <Button type="submit" size="lg" fullWidth loading={isSubmitting}>
          Criar minha conta
        </Button>
      </form>
      <p className="mt-8 text-center text-sm text-muted">
        Já tem conta?{' '}
        <Link to="/entrar" className="font-medium text-brand hover:underline">
          Entrar
        </Link>
      </p>
    </AuthLayout>
  )
}
