import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { serverStorage } from '@/api/serverStorage'
import type { DynDnsResponse } from '@/types/dns'

interface DynDnsStore {
  entries: DynDnsResponse[]
  addEntry: (entry: DynDnsResponse) => void
  updateEntry: (bulkId: string, data: Partial<DynDnsResponse>) => void
  removeEntry: (bulkId: string) => void
  clearAll: () => void
}

export const useDynDnsStore = create<DynDnsStore>()(
  persist(
    (set) => ({
      entries: [],
      addEntry: (entry) =>
        set((state) => ({ entries: [...state.entries, entry] })),
      updateEntry: (bulkId, data) =>
        set((state) => ({
          entries: state.entries.map((e) =>
            e.bulkId === bulkId ? { ...e, ...data } : e
          ),
        })),
      removeEntry: (bulkId) =>
        set((state) => ({
          entries: state.entries.filter((e) => e.bulkId !== bulkId),
        })),
      clearAll: () => set({ entries: [] }),
    }),
    {
      name: 'dyndns-entries',
      storage: createJSONStorage(() => serverStorage),
      // Do not hydrate on module load — the user may not be authenticated yet.
      // useAuth triggers rehydrate() after login and clears the store on logout.
      skipHydration: true,
    }
  )
)
