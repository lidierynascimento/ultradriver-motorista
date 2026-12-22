import { create } from "zustand";

type Ride = {
  id: string; category: string; passengerName: string; passengerAvatar: string;
  price: string; origin: string; destination: string; destinationAddress: string;
  originCoordinate: { latitude: number; longitude: number }; destinationCoordinate: { latitude: number; longitude: number }; distance: string; duration: string;
  status: string;
};
type State = {
  online: boolean; showEarnings: boolean; accepted: boolean; selectedId: string | null;
  refusedIds: string[]; completedIds: string[]; rides: Ride[]; error: string;
  setOnline: (v: boolean) => void; toggleEarnings: () => void; select: (id: string) => void;
  accept: () => Promise<void>; refuse: () => Promise<boolean>; finish: () => Promise<boolean>;
};
let tokenGetter: () => Promise<string | null> = async () => null;
export function setDriverTokenGetter(fn: typeof tokenGetter) { tokenGetter = fn; }
const base = (process.env.EXPO_PUBLIC_API_URL || "https://api-backend.ultradriver.com.br").replace(/\/$/, "");
async function api(path: string, body?: unknown) {
  const token = await tokenGetter();
  if (!token) throw new Error("Sessão indisponível.");
  const res = await fetch(base + path, { method: body === undefined ? "GET" : "POST",
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}) });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Falha na conexão.");
  return data;
}
const currency = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
function ride(r: any): Ride {
  const origin = r.originAddress ?? r.origin_address;
  const destination = r.destinationAddress ?? r.destination_address;
  return { id: r.id, category: ({ ultra: "Popular", premium: "Premium", mulher: "Mulher", pet: "Pet", moto: "Moto", entregas: "Entregas" } as Record<string,string>)[r.category] || r.category,
    passengerName: r.passengerName || "Passageiro", passengerAvatar: r.passengerAvatar || "",
    originCoordinate: { latitude: Number(r.originLat ?? r.origin_lat), longitude: Number(r.originLng ?? r.origin_lng) },
    price: currency(r.priceCents ?? r.price_cents ?? 0), origin, destination, destinationAddress: destination,
    destinationCoordinate: { latitude: Number(r.destinationLat ?? r.destination_lat), longitude: Number(r.destinationLng ?? r.destination_lng) },
    distance: ((r.distanceMeters ?? r.distance_meters ?? 0) / 1000).toLocaleString("pt-BR") + " km",
    duration: Math.ceil((r.durationSeconds ?? r.duration_seconds ?? 0) / 60) + " min", status: r.status };
}
let lastHeartbeat = 0;
export async function refreshDriver() {
  if (!useDriverStore.getState().online) return;
  try {
    if (Date.now() - lastHeartbeat > 15000) {
      await api("/driver/availability", { online: true });
      lastHeartbeat = Date.now();
    }
    const data = await api("/driver/requests");
    if (!useDriverStore.getState().online) return;
    const active = data.active ? ride(data.active) : null;
    const rides = (data.items || []).map(ride) as Ride[];
    const s = useDriverStore.getState();
    useDriverStore.setState({ rides: active ? [active, ...rides] : rides, accepted: !!active,
      selectedId: active?.id ?? (rides.some(r => r.id === s.selectedId) ? s.selectedId : rides.find(r => !s.refusedIds.includes(r.id))?.id ?? null), error: "" });
  } catch (e) { useDriverStore.setState({ error: e instanceof Error ? e.message : "Falha de conexão." }); }
}
export const useDriverStore = create<State>((set, get) => ({
  online: false, showEarnings: true, accepted: false, selectedId: null, refusedIds: [], completedIds: [], rides: [], error: "",
  setOnline: (online) => {
    if (!online && get().accepted) return;
    set({ online, ...(!online ? { rides: [], selectedId: null } : {}) });
    if (online) { lastHeartbeat = 0; void refreshDriver(); }
    else void api("/driver/availability", { online: false }).catch(() => {});
  },
  toggleEarnings: () => set(s => ({ showEarnings: !s.showEarnings })),
  select: selectedId => set({ selectedId }),
  accept: async () => {
    const s = get(); if (!s.online || !s.selectedId || s.accepted) return;
    try { await api("/driver/trips/" + s.selectedId + "/accept", {}); set({ accepted: true }); await refreshDriver(); }
    catch (e) { set({ error: e instanceof Error ? e.message : "Corrida indisponível." }); await refreshDriver(); }
  },
  refuse: async () => {
    const id = get().selectedId;
    if (!id) return false;
    try {
      await api("/driver/trips/" + id + "/reject", {});
      set(s => {
        const refusedIds = [...s.refusedIds, id];
        return { refusedIds, rides: s.rides.filter(r => r.id !== id), selectedId: null };
      });
      await refreshDriver();
      return true;
    } catch (e) {
      await refreshDriver();
      set({ error: e instanceof Error ? e.message : "Não foi possível recusar." });
      return false;
    }
  },
  finish: async () => {
    const s = get(); const r = s.rides.find(x => x.id === s.selectedId); if (!r) return false;
    const status = r.status === "driver_found" ? "driver_en_route" : r.status === "driver_en_route" ? "in_progress" : "completed";
    try { await api("/driver/trips/" + r.id + "/advance", { status }); await refreshDriver(); return true; }
    catch (e) { set({ error: e instanceof Error ? e.message : "Falha ao atualizar corrida." }); return false; }
  },
}));

export async function getNavigation(id: string, lat: number, lng: number) {
  return api("/driver/trips/" + id + "/navigation", { lat, lng }) as Promise<{
    distanceMeters: number; durationSeconds: number; polyline: string;
  }>;
}

export async function cancelDriverTrip(id: string, reason: string, detail?: string) {
  await api("/driver/trips/" + id + "/cancel", { reason, detail });
  await refreshDriver();
}
export function ratePassenger(id: string, rating: number) {
  return api("/trips/" + id + "/rating", { rating });
}
export function getDriverProfile() { return api("/me/roles"); }
export async function saveDriverVehicle(vehicleModel: string, vehiclePlate: string) {
  const token = await tokenGetter();
  if (!token) throw new Error("Sessão indisponível.");
  const res = await fetch(base + "/me/driver/vehicle", {
    method: "PATCH", headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
    body: JSON.stringify({ vehicleModel, vehiclePlate }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Não foi possível salvar.");
  return data;
}
