import { create } from "zustand";

export type ExpenseCategory = "Combustível" | "Manutenção" | "Pneus" | "Seguro" | "Aluguel" | "Outros";
export const expenseCategories: ExpenseCategory[] = ["Combustível", "Manutenção", "Pneus", "Seguro", "Aluguel", "Outros"];
export type Period = "Hoje" | "7 dias" | "Mês";
export type Expense = { id: string; date: string; category: ExpenseCategory; amount: number; description: string };
export type WorkDay = { date: string; revenue: number; km: number; minutes: number; rides: number };
export type Vehicle = { consumption: number; fuelPrice: number; maintenancePerKm: number; fixedMonthly: number; monthlyKm: number };

export function dateKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
function daysAgo(n: number) { const d = new Date(); d.setDate(d.getDate() - n); return dateKey(d); }
const days: WorkDay[] = Array.from({ length: 30 }, (_, i) => ({
  date: daysAgo(i), revenue: i === 0 ? 148.5 : 110 + (i * 23 % 95),
  km: i === 0 ? 60.6 : 45 + (i * 7 % 35), minutes: i === 0 ? 200 : 150 + (i * 13 % 100),
  rides: i === 0 ? 8 : 6 + i % 7,
}));
const expenses: Expense[] = days.flatMap((d, i) => [
  { id: `fuel-${i}`, date: d.date, category: "Combustível" as const, amount: i === 0 ? 30 : 25 + i % 12, description: "Abastecimento" },
  { id: `other-${i}`, date: d.date, category: "Manutenção" as const, amount: i === 0 ? 12 : 8 + i % 6, description: "Reserva de manutenção" },
]);

export function inPeriod(date: string, period: Period) {
  const today = dateKey();
  return date <= today && (period === "Hoje" ? date === today : period === "7 dias" ? date >= daysAgo(6) : date.slice(0, 7) === today.slice(0, 7));
}
export function summarize(work: WorkDay[], costs: Expense[], period: Period) {
  const records = work.filter(d => inPeriod(d.date, period));
  const entries = costs.filter(d => inPeriod(d.date, period));
  const revenue = records.reduce((a, d) => a + d.revenue, 0);
  const km = records.reduce((a, d) => a + d.km, 0);
  const minutes = records.reduce((a, d) => a + d.minutes, 0);
  const rides = records.reduce((a, d) => a + d.rides, 0);
  const cost = entries.reduce((a, d) => a + d.amount, 0);
  const profit = revenue - cost;
  return { revenue, cost, profit, km, minutes, rides, perKm: km ? revenue / km : 0, profitKm: km ? profit / km : 0, perHour: minutes ? revenue * 60 / minutes : 0, entries, records };
}
export const brl = (n: number) => `R$ ${n.toFixed(2).replace(".", ",")}`;
export const numberBR = (n: number) => n.toFixed(1).replace(".", ",");
type ManagementState = {
  work: WorkDay[]; expenses: Expense[]; goal: number; vehicle: Vehicle;
  shiftStartedAt: number | null; shiftAccumulatedMs: number; shiftStatus: "idle" | "running" | "paused" | "finished";
  startShift: () => void; pauseShift: () => void; finishShift: () => void;
  addExpense: (entry: Omit<Expense, "id" | "date">) => void;
  removeExpense: (id: string) => void; setGoal: (goal: number) => void; setVehicle: (vehicle: Vehicle) => void;
};
export const useManagement = create<ManagementState>((set) => ({
  work: days, expenses, goal: 200,
  shiftStartedAt: null, shiftAccumulatedMs: 0, shiftStatus: "idle",
  startShift: () => set(s => s.shiftStatus === "running" ? s : ({
    shiftStartedAt: Date.now(), shiftStatus: "running",
    shiftAccumulatedMs: s.shiftStatus === "finished" ? 0 : s.shiftAccumulatedMs,
  })),
  pauseShift: () => set(s => s.shiftStatus !== "running" || s.shiftStartedAt === null ? s : ({
    shiftAccumulatedMs: s.shiftAccumulatedMs + Date.now() - s.shiftStartedAt, shiftStartedAt: null, shiftStatus: "paused",
  })),
  finishShift: () => set(s => ({
    shiftAccumulatedMs: s.shiftAccumulatedMs + (s.shiftStartedAt === null ? 0 : Date.now() - s.shiftStartedAt),
    shiftStartedAt: null, shiftStatus: "finished",
  })),
  vehicle: { consumption: 10, fuelPrice: 6.2, maintenancePerKm: 0.15, fixedMonthly: 450, monthlyKm: 4000 },
  addExpense: entry => set(s => ({ expenses: [{ ...entry, id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, date: dateKey() }, ...s.expenses] })),
  removeExpense: id => set(s => ({ expenses: s.expenses.filter(e => e.id !== id) })),
  setGoal: goal => set({ goal }),
  setVehicle: vehicle => set({ vehicle }),
}));
