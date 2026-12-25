/** O que a empresa gastou, missão por missão, com a taxa aberta. Nada aqui conhece a tela. */
import { priced } from "@/lib/company";
import { monthKey, monthName, role } from "@/lib/missions";
import { earned } from "@/lib/worker";

const cents = (n) => Math.round(n * 100) / 100;
const add = (list, key) => cents(list.reduce((t, x) => t + x[key], 0));
/** Uma linha por missão em que alguém trabalhou: { id, date, role, unit, people, hours, pay, fee, total, open }. open: falta confirmar horas. */
export const costRows = (list) => list.filter((m) => !m.canceled).flatMap((m) => {
  const done = m.people.filter((p) => ["finalizada", "analise"].includes(p.status));
  if (!done.length) return [];
  const pay = cents(done.reduce((t, p) => t + earned(m, p), 0));
  const total = cents(done.reduce((t, p) => t + priced(m, earned(m, p)), 0));
  return [{ id: m.id, date: m.date, role: m.role, unit: m.unitId, people: done.length, hours: pay / m.rate, pay, fee: cents(total - pay), total, open: done.some((p) => !p.hoursOk) }];
}).sort((a, b) => b.date.localeCompare(a.date));
export const costSum = (rows) => ({ pay: add(rows, "pay"), fee: add(rows, "fee"), total: add(rows, "total"), hours: add(rows, "hours"), open: rows.filter((r) => r.open).length });
/** Os meses com gasto, do mais novo ao mais antigo. O atual aparece sempre. */
export const costMonthsOf = (rows, day) => [...new Set([monthKey(day), ...rows.map((r) => monthKey(r.date))])].sort().reverse().map((key) => [key, monthName(key)]);
/** by: "unit" ou "role". */
export function costBy(rows, by, unitName) {
  const sums = new Map();
  rows.forEach((r) => { const x = sums.get(r[by]) || { value: 0, hours: 0, n: 0 }; sums.set(r[by], { value: cents(x.value + r.total), hours: x.hours + r.hours, n: x.n + 1 }); });
  return [...sums].map(([id, x]) => ({ id, name: by === "unit" ? unitName(id) : role(id).name, ...x })).sort((a, b) => b.value - a.value);
}
