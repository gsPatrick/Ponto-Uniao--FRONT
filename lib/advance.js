/**
 * As contas do Pix da pessoa: antecipar e o dia do repasse. As mesmas da API, em centavos.
 * As regras vêm de quem chama: as de agora para um pedido novo. O pedido guarda o resultado e nunca é refeito.
 */
import { addDays, parse } from "@/lib/missions";
import { holidayOf } from "@/lib/holidays";
import { PAYOUT_HOLIDAY } from "@/lib/rules";
import { addWorkdays, isWorkday } from "@/lib/workdays";

const cents = (value) => Math.round(value * 100);
/** { total, pct, fee, net, until }. A taxa arredonda uma vez, sobre o total. until: "AAAA-MM-DDTHH:00". */
export function quoteAdvance(items, rules, day) {
  const total = items.reduce((t, i) => t + cents(i.pay), 0);
  const fee = Math.round((total * Math.round(rules.ADVANCE_FEE * 100)) / 10000);
  return { total: total / 100, pct: rules.ADVANCE_FEE, fee: fee / 100, net: (total - fee) / 100, until: `${addWorkdays(day, rules.ADVANCE_DAYS)}T${String(rules.ADVANCE_UNTIL).padStart(2, "0")}:00` };
}
/** O repasse de uma hora confirmada neste dia. Na própria data do repasse, já é o da outra semana. */
export function payoutOf(day, weekday, holiday = PAYOUT_HOLIDAY) {
  const base = addDays(day, ((weekday - parse(day).getDay() + 7) % 7) || 7);
  if (holiday === "manter" || !holidayOf(base)) return base;
  let d = base;
  do d = addDays(d, holiday === "antes" ? -1 : 1); while (!isWorkday(d));
  return d > day ? d : payoutOf(base, weekday, holiday); // o dia útil anterior já passou ou é hoje
}
/** Os Pix e o próximo, com as semanas vazias no meio. O dia do repasse pode ter mudado: cada Pix fica no dia dele. */
export function fillWeeks(paid, next, least) {
  const list = [next];
  const gap = () => list.unshift({ date: addDays(list[0].date, -7), items: [], total: 0, empty: true });
  for (const p of paid) {
    while ((parse(list[0].date) - parse(p.date)) / 864e5 > 10.5) gap();
    list.unshift(p);
  }
  while (list.length < least) gap();
  return list;
}
