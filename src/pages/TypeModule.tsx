import { Plus } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { CategoryManager } from '@/components/categories/CategoryManager'
import { RecurringManager } from '@/components/recurring/RecurringManager'
import { TransactionsView } from '@/components/transactions/TransactionsView'
import { Button } from '@/components/ui/Button'
import { PageHeader, Tabs } from '@/components/ui/Display'
import { useEditorStore } from '@/stores/editor.store'
import type { TransactionType } from '@/types'

type Tab = 'movimentacoes' | 'recorrentes' | 'categorias'

const COPY: Record<TransactionType, { title: string; subtitle: string; add: string; list: string }> = {
  income: {
    title: 'Receitas',
    subtitle: 'Salários, vendas, serviços, investimentos e outras fontes.',
    add: 'Nova receita',
    list: 'Receitas',
  },
  expense: {
    title: 'Despesas',
    subtitle: 'Alimentação, moradia, transporte, lazer e tudo que sai do seu bolso.',
    add: 'Nova despesa',
    list: 'Despesas',
  },
}

/** Módulo de receitas ou despesas: lista, recorrentes e categorias. */
export default function TypeModule({ type }: { type: TransactionType }) {
  const [params, setParams] = useSearchParams()
  const openNew = useEditorStore((s) => s.openNew)
  const raw = params.get('aba')
  const tab: Tab = raw === 'recorrentes' || raw === 'categorias' ? raw : 'movimentacoes'
  const copy = COPY[type]

  return (
    <>
      <PageHeader
        title={copy.title}
        subtitle={copy.subtitle}
        actions={
          <Button icon={<Plus className="size-4" />} onClick={() => openNew(type)}>
            {copy.add}
          </Button>
        }
      />
      <div className="mb-5">
        <Tabs<Tab>
          value={tab}
          onChange={(v) => setParams(v === 'movimentacoes' ? {} : { aba: v }, { replace: true })}
          tabs={[
            { value: 'movimentacoes', label: copy.list },
            { value: 'recorrentes', label: 'Recorrentes' },
            { value: 'categorias', label: 'Categorias' },
          ]}
        />
      </div>
      {tab === 'movimentacoes' && <TransactionsView key={type} fixedType={type} />}
      {tab === 'recorrentes' && <RecurringManager key={type} type={type} />}
      {tab === 'categorias' && <CategoryManager key={type} type={type} />}
    </>
  )
}
