import type { Session, User } from '@supabase/supabase-js'
import { create } from 'zustand'
import { supabase } from '@/lib/supabase'
import { useDataStore } from './data.store'

interface AuthState {
  session: Session | null
  user: User | null
  /** true enquanto verificamos se já existe uma sessão salva no navegador. */
  initializing: boolean
  /** true quando a pessoa chegou pelo link de "recuperar senha" do e-mail. */
  recovery: boolean
  init: () => () => void
  clearRecovery: () => void
}

export const useAuthStore = create<AuthState>((set) => ({
  session: null,
  user: null,
  initializing: true,
  recovery: false,

  init: () => {
    let active = true

    void supabase.auth.getSession().then(({ data }) => {
      if (!active) return
      set((s) => ({
        session: data.session,
        user: data.session?.user ?? null,
        initializing: s.initializing ? false : s.initializing,
      }))
    })

    // Atenção: nada de `await` de chamadas do Supabase dentro deste callback (risco de travar).
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return
      if (event === 'SIGNED_OUT') useDataStore.getState().reset()
      set((s) => ({
        session,
        user: session?.user ?? null,
        initializing: false,
        recovery: event === 'PASSWORD_RECOVERY' ? true : event === 'SIGNED_OUT' ? false : s.recovery,
      }))
    })

    return () => {
      active = false
      sub.subscription.unsubscribe()
    }
  },

  clearRecovery: () => set({ recovery: false }),
}))
