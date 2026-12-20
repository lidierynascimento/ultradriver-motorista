import { dateKey } from "./management";
export type RideReceipt = {
  id: string; date: string; time: string; customer: string; origin: string; destination: string;
  km: number; minutes: number; fare: number; discount: number; fee: number;
  cost: number; cbs: number; iss: number; payment: string;
};
const yesterday = new Date(); yesterday.setDate(yesterday.getDate() - 1);
// Exemplos demonstrativos. Valores fiscais reais devem vir do emissor.
export const rideReceipts: RideReceipt[] = [
  { id: "UD-1001", date: dateKey(), time: "14:32", customer: "Ana M.", origin: "Praça da República", destination: "Nazaré, Belém", km: 6.8, minutes: 18, fare: 20.9, discount: 2, fee: 2.47, cost: 4.2, cbs: .18, iss: .35, payment: "Pix" },
  { id: "UD-1002", date: dateKey(), time: "12:08", customer: "Pedro A.", origin: "Umarizal", destination: "Marco, Belém", km: 9.2, minutes: 24, fare: 24.5, discount: 0, fee: 3.1, cost: 5.7, cbs: .22, iss: .4, payment: "Cartão" },
  { id: "UD-1003", date: dateKey(yesterday), time: "18:45", customer: "Marina L.", origin: "Batista Campos", destination: "Campina, Belém", km: 5.1, minutes: 14, fare: 16, discount: 0, fee: 2, cost: 3.1, cbs: .14, iss: .28, payment: "Dinheiro" },
];
export function receiptTotals(r: RideReceipt) {
  const paid = r.fare - r.discount;
  return { paid, net: paid - r.fee - r.cost - r.cbs - r.iss };
}
