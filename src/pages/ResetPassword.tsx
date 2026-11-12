import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { PasswordInput } from '@/components/ui/Field'
import { FullScreenLoader } from '@/components/ui/Spinner'
import { AuthLayout, FormAlert } from '@/layout/AuthLayout'
import { resetSchema, type ResetValues } from '@/schemas'
import * as authApi from '@/services/auth.service'
import { errorText } from '@/services/errors'
import { useAuthStore } from '@/stores/auth.store'
import { toast } from '@/stores/ui.store'

/** Tela aberta pelo link do e-mail de recuperação (o Supabase já cria uma sessão temporária). */
export default function ResetPassword() {
  const navigate = useNavigate()
  const initializing = useAuthStore((s) => s.initializing)
  const user = useAuthStore((s) => s.user)
  const clearRecovery = useAuthStore((s) => s.clearRecovery)
  const [error, setError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetValues>({ resolver: zodResolver(resetSchema), defaultValues: { password: '', confirm: '' } })

  if (initializing) return <FullScreenLoader />

  if (!user) {
    return (
      <AuthLayout title="Link inválido ou expirado">
        <p className="text-sm leading-relaxed text-muted">
          Esse link de recuperação não funciona mais. Peça um novo link para criar sua senha.
        </p>
        <Link to="/recuperar-senha" className="mt-6 inline-block">
          <Button>Pedir novo link</Button>
        </Link>
      </AuthLayout>
    )
  }

  async function onSubmit({ password }: ResetValues) {
    setError(null)
    try {
      await authApi.updatePassword(password)
      clearRecovery()
      toast.success('Senha alterada', 'Pronto! Você já pode usar a nova senha.')
      navigate('/', { replace: true })
    } catch (err) {
      setError(errorText(err))
    }
  }

  return (
    <AuthLayout title="Crie uma nova senha" subtitle="Escolha uma senha que só você saiba.">
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        <FormAlert message={error} />
        <PasswordInput
          label="Nova senha"
          autoComplete="new-password"
          hint="Use pelo menos 8 caracteres."
          error={errors.password?.message}
          {...register('password')}
        />
        <PasswordInput
          label="Repita a nova senha"
          autoComplete="new-password"
          error={errors.confirm?.message}
          {...register('confirm')}
        />
        <Button type="submit" size="lg" fullWidth loading={isSubmitting}>
          Salvar nova senha
        </Button>
      </form>
    </AuthLayout>
  )
}
