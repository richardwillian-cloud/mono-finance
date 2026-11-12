import { create } from 'zustand'
import { addDays, endOfMonth, startOfMonth, todayISO } from '@/utils/date'
import { defaultPeriod, shiftPeriod, type PeriodPreset, type PeriodState } from '@/utils/period'

interface PeriodStore extends PeriodState {
  setPreset: (preset: PeriodPreset) => void
  shift: (dir: 1 | -1) => void
  goToToday: () => void
  setCustom: (start: string, end: string) => void
}

export const usePeriodStore = create<PeriodStore>((set, get) => ({
  ...defaultPeriod(),
  setPreset: (preset) => {
    const cur = get()
    if (preset === 'custom') {
      // ao abrir "personalizado", parte do período que já estava na tela
      const today = todayISO()
      const base = cur.preset === 'custom' ? cur.anchor : cur.anchor || today
      set({
        preset,
        customStart: cur.preset === 'custom' ? cur.customStart : startOfMonth(base),
        customEnd: cur.preset === 'custom' ? cur.customEnd : endOfMonth(base),
      })
    } else {
      set({ preset, anchor: cur.preset === 'custom' ? cur.customEnd : cur.anchor })
    }
  },
  shift: (dir) => set((s) => shiftPeriod(s, dir)),
  goToToday: () => set({ anchor: todayISO() }),
  setCustom: (start, end) => {
    if (!start || !end) return
    set(start <= end ? { customStart: start, customEnd: end } : { customStart: end, customEnd: start })
  },
}))

export { addDays }
