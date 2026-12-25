/** Dia útil: de segunda a sexta, fora dos feriados nacionais. Carnaval e Corpus Christi também não contam, como nos bancos. A mesma conta da API. */
import { holidayOf } from "@/lib/holidays";
import { addDays, parse } from "@/lib/missions";

export const isWorkday = (day) => ![0, 6].includes(parse(day).getDay()) && !holidayOf(day);
/** O n-ésimo dia útil depois deste. */
export function addWorkdays(day, n) {
  let d = day;
  for (let left = n; left > 0;) { d = addDays(d, 1); if (isWorkday(d)) left -= 1; }
  return d;
}
