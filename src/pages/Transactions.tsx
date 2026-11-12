import { Plus } from 'lucide-react'
import { TransactionsView } from '@/components/transactions/TransactionsView'
import { Button } from '@/components/ui/Button'
import { PageHeader } from '@/components/ui/Display'
import { useEditorStore } from '@/stores/editor.store'

export default function Transactions() {
  const openNew = useEditorStore((s) => s.openNew)
  return (
    <>
      <PageHeader
        title="Transações"
        subtitle="Todas as suas receitas e despesas em um só lugar."
        actions={
          <Button icon={<Plus className="size-4" />} onClick={() => openNew()}>
            Nova transação
          </Button>
        }
      />
      <TransactionsView />
    </>
  )
}
