import { create } from "zustand";

export const rideRequests = [
  { id: "1", category: "Popular", passengerName: "Ana Martins", passengerAvatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=160", price: "R$ 18,90", origin: "Praça da República", destination: "Nazaré, Belém", destinationAddress: "Av. Nazaré, 1000, Nazaré, Belém - PA", destinationCoordinate: { latitude: -1.4504, longitude: -48.4836 }, distance: "6,8 km", duration: "18 min" },
  { id: "2", category: "Premium", passengerName: "Pedro Alves", passengerAvatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=160", price: "R$ 24,50", origin: "Umarizal", destination: "Marco, Belém", destinationAddress: "Av. Almirante Barroso, 2000, Marco, Belém - PA", destinationCoordinate: { latitude: -1.4488, longitude: -48.4648 }, distance: "9,2 km", duration: "24 min" },
  { id: "3", category: "Popular", passengerName: "Marina Lima", passengerAvatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=160", price: "R$ 16,00", origin: "Batista Campos", destination: "Campina, Belém", destinationAddress: "Av. Presidente Vargas, 500, Campina, Belém - PA", destinationCoordinate: { latitude: -1.4522, longitude: -48.4954 }, distance: "5,1 km", duration: "14 min" },
  { id: "4", category: "Popular", passengerName: "Lucas Rocha", passengerAvatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=160", price: "R$ 21,30", origin: "São Brás", destination: "Nazaré, Belém", destinationAddress: "Av. Nazaré, 1000, Nazaré, Belém - PA", destinationCoordinate: { latitude: -1.4504, longitude: -48.4836 }, distance: "7,4 km", duration: "20 min" },
];

type DriverState = {
  online: boolean; showEarnings: boolean; accepted: boolean;
  selectedId: string | null; refusedIds: string[]; completedIds: string[];
  setOnline: (v: boolean) => void; toggleEarnings: () => void;
  select: (id: string) => void; accept: () => void; refuse: () => void; finish: () => void;
};
export const useDriverStore = create<DriverState>((set) => ({
  online: true, showEarnings: true, accepted: false, selectedId: "1", refusedIds: [], completedIds: [],
  setOnline: (online) => set({ online }),
  toggleEarnings: () => set((s) => ({ showEarnings: !s.showEarnings })),
  select: (selectedId) => set((s) => s.accepted || s.refusedIds.includes(selectedId) || s.completedIds.includes(selectedId) ? s : { selectedId }),
  accept: () => set((s) => s.online && s.selectedId ? { accepted: true } : s),
  finish: () => set((s) => {
    if (!s.accepted || !s.selectedId) return s;
    const completedIds = [...s.completedIds, s.selectedId];
    const next = rideRequests.find(r => !s.refusedIds.includes(r.id) && !completedIds.includes(r.id));
    return { accepted: false, completedIds, selectedId: next?.id ?? null };
  }),
  refuse: () => set((s) => {
    const refusedIds = s.accepted ? s.refusedIds : [...s.refusedIds, ...(s.selectedId ? [s.selectedId] : [])];
    const next = rideRequests.find(r => !refusedIds.includes(r.id) && !s.completedIds.includes(r.id));
    return { accepted: false, refusedIds, selectedId: next?.id ?? null };
  }),
}));
