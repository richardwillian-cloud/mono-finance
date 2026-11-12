import { create } from 'zustand'
import type { Transaction, TransactionType } from '@/types'

/** Controla os modais globais de transação (qualquer página pode abrir). */
interface EditorStore {
  formOpen: boolean
  editing: Transaction | null
  defaultType: TransactionType
  detail: Transaction | null
  openNew: (type?: TransactionType) => void
  openEdit: (t: Transaction) => void
  closeForm: () => void
  openDetail: (t: Transaction) => void
  closeDetail: () => void
}

export const useEditorStore = create<EditorStore>((set) => ({
  formOpen: false,
  editing: null,
  defaultType: 'expense',
  detail: null,
  openNew: (type = 'expense') => set({ formOpen: true, editing: null, defaultType: type, detail: null }),
  openEdit: (t) => set({ formOpen: true, editing: t, defaultType: t.type, detail: null }),
  closeForm: () => set({ formOpen: false }),
  openDetail: (t) => set({ detail: t }),
  closeDetail: () => set({ detail: null }),
}))
