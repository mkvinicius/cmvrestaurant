import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface AppState {
  stationId: 'cashier' | 'scale1' | 'scale2';
  isOnline: boolean;
  syncQueue: SyncEvent[];

  setStationId: (id: 'cashier' | 'scale1' | 'scale2') => void;
  setOnline: (val: boolean) => void;
  addToSyncQueue: (event: Omit<SyncEvent, 'id' | 'status' | 'createdAt'>) => void;
  clearSynced: () => void;
  processSyncQueue: () => Promise<void>;
}

interface SyncEvent {
  id: string;
  type: string;
  method: string;
  url: string;
  body?: any;
  status: 'PENDING' | 'SYNCED' | 'FAILED';
  createdAt: number;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      stationId: 'cashier',
      isOnline: true,
      syncQueue: [],

      setStationId: (id) => set({ stationId: id }),

      setOnline: (val) => set({ isOnline: val }),

      addToSyncQueue: (event) => {
        const id = crypto.randomUUID();
        set((state) => ({
          syncQueue: [...state.syncQueue, { ...event, id, status: 'PENDING', createdAt: Date.now() }],
        }));
      },

      clearSynced: () => {
        set((state) => ({
          syncQueue: state.syncQueue.filter(e => e.status !== 'SYNCED'),
        }));
      },

      processSyncQueue: async () => {
        const state = get();
        if (!state.isOnline) return;

        const pending = state.syncQueue.filter(e => e.status === 'PENDING');
        for (const event of pending) {
          try {
            await fetch(event.url, {
              method: event.method,
              headers: event.body ? { 'Content-Type': 'application/json' } : {},
              body: event.body ? JSON.stringify(event.body) : undefined,
            });
            set((s) => ({
              syncQueue: s.syncQueue.map(e =>
                e.id === event.id ? { ...e, status: 'SYNCED' as const } : e
              ),
            }));
          } catch {
            set((s) => ({
              syncQueue: s.syncQueue.map(e =>
                e.id === event.id ? { ...e, status: 'FAILED' as const } : e
              ),
            }));
          }
        }
        get().clearSynced();
      },
    }),
    { name: 'restaurantos-app' }
  )
);
