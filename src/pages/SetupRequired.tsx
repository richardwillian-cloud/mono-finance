import { DatabaseZap } from 'lucide-react'
import { Logo } from '@/components/ui/Logo'

/** Mostrada quando as variáveis do Supabase não foram configuradas — nada finge funcionar. */
export default function SetupRequired() {
  return (
    <div className="grid min-h-dvh place-items-center px-4 py-10">
      <div className="surface-card w-full max-w-xl p-6 sm:p-8">
        <Logo />
        <div className="mt-8 grid size-12 place-items-center rounded-2xl bg-warn/15 text-warn">
          <DatabaseZap className="size-6" />
        </div>
        <h1 className="mt-4 text-xl font-semibold tracking-tight">Falta conectar o banco de dados</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          O MONO Finance usa o Supabase para login e para guardar os dados. As variáveis abaixo ainda não foram
          configuradas neste ambiente.
        </p>
        <ol className="mt-6 space-y-4 text-sm leading-relaxed">
          <li>
            <strong>1.</strong> Crie um projeto gratuito em <span className="text-brand">supabase.com</span>.
          </li>
          <li>
            <strong>2.</strong> No <em>SQL Editor</em>, cole e execute o arquivo{' '}
            <code className="rounded bg-white/8 px-1.5 py-0.5 text-xs">supabase/schema.sql</code>.
          </li>
          <li>
            <strong>3.</strong> Copie <code className="rounded bg-white/8 px-1.5 py-0.5 text-xs">.env.example</code> para{' '}
            <code className="rounded bg-white/8 px-1.5 py-0.5 text-xs">.env</code> e preencha:
            <pre className="mt-2 overflow-x-auto rounded-xl border border-line bg-base/70 p-3 text-xs">
              {`VITE_SUPABASE_URL=https://SEU-PROJETO.supabase.co\nVITE_SUPABASE_ANON_KEY=sua-chave-publica`}
            </pre>
          </li>
          <li>
            <strong>4.</strong> Reinicie o servidor (<code className="rounded bg-white/8 px-1.5 py-0.5 text-xs">npm run dev</code>)
            ou refaça o deploy.
          </li>
        </ol>
        <p className="mt-6 text-xs text-muted">Use apenas a chave pública (anon). Nunca a service_role.</p>
      </div>
    </div>
  )
}
