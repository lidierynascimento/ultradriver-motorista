import { create } from "zustand";

type DriverState = { online: boolean; showEarnings: boolean; accepted: boolean; setOnline: (v: boolean) => void; toggleEarnings: () => void; accept: () => void; refuse: () => void };
export const useDriverStore = create<DriverState>((set) => ({
  online: true, showEarnings: true, accepted: false,
  setOnline: (online) => set({ online }),
  toggleEarnings: () => set((s) => ({ showEarnings: !s.showEarnings })),
  accept: () => set({ accepted: true }),
  refuse: () => set({ accepted: false }),
}));
