import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { Logo } from '@/components/ui/Logo'

export default function NotFound() {
  return (
    <div className="grid min-h-dvh place-items-center px-4">
      <div className="text-center">
        <Logo className="mx-auto mb-8 w-fit" />
        <p className="num text-6xl font-semibold text-brand">404</p>
        <h1 className="mt-3 text-xl font-semibold">Página não encontrada</h1>
        <p className="mt-1.5 text-sm text-muted">O endereço que você acessou não existe ou foi movido.</p>
        <Link to="/" className="mt-6 inline-block">
          <Button>Voltar ao início</Button>
        </Link>
      </div>
    </div>
  )
}
