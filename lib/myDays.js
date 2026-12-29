/** O calendário das missões da pessoa: o que ela tem em cada dia, do que já foi pago ao que ainda vem. */
import { monthKey } from "@/lib/missions";

/** paid: o que já caiu no Pix. A mesma missão pode estar nas duas listas; vale a da pessoa, que abre os detalhes. */
export function myDays({ mine, paid = [], classes = [] }) {
  const ids = new Set(mine.map(({ m }) => m.id)), old = paid.filter((i) => i.date && !ids.has(i.id));
  const marked = [...new Set([...mine.filter(({ m }) => !m.canceled).map(({ m }) => m.date), ...old.map((i) => i.date), ...classes.map((t) => t.date)])].sort();
  return {
    marked,
    on: (day) => ({ missions: mine.filter(({ m }) => m.date === day), paid: old.filter((i) => i.date === day), classes: classes.filter((t) => t.date === day) }),
  };
}
/** Abre na próxima missão, para o dia dela já aparecer. Sem próxima, hoje. */
export const firstDay = (coming, today) => coming.map(({ m }) => m.date).sort().find((d) => d >= today) ?? today;
/** Do mês da missão mais antiga ao da última que ela tem, ou ao último em que já dá para reservar. */
export const monthsOf = (marked, today, until) => ({ first: monthKey([marked[0] ?? today, today].sort()[0]), last: monthKey([marked.at(-1) ?? today, until].sort()[1]) });
