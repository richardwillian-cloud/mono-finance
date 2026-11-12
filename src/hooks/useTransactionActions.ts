import { useCallback } from 'react'
import { errorText } from '@/services/errors'
import { useDataStore } from '@/stores/data.store'
import { confirmAction, toast } from '@/stores/ui.store'
import type { Transaction } from '@/types'

/** Ações compartilhadas (excluir / concluir) com confirmação e avisos. */
export function useTransactionActions() {
  const removeTransaction = useDataStore((s) => s.removeTransaction)
  const completeTransaction = useDataStore((s) => s.completeTransaction)

  const remove = useCallback(
    async (t: Transaction): Promise<boolean> => {
      const ok = await confirmAction({
        title: 'Excluir esta movimentação?',
        description: `"${t.description}" será apagada de forma definitiva e o saldo e os gráficos serão recalculados.`,
        confirmLabel: 'Excluir',
        danger: true,
      })
      if (!ok) return false
      try {
        await removeTransaction(t.id)
        toast.success('Movimentação excluída')
        return true
      } catch (err) {
        toast.error('Não foi possível excluir', errorText(err))
        return false
      }
    },
    [removeTransaction],
  )

  const complete = useCallback(
    async (t: Transaction): Promise<boolean> => {
      try {
        await completeTransaction(t.id)
        toast.success('Marcada como concluída', 'O valor já entrou no cálculo do seu saldo.')
        return true
      } catch (err) {
        toast.error('Não foi possível atualizar', errorText(err))
        return false
      }
    },
    [completeTransaction],
  )

  return { remove, complete }
}
