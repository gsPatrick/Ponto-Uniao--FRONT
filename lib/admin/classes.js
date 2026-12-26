/** Turmas presenciais no painel: situação, contas e o que falta preencher. Mesmo formato da API: start e hours em horas. */
import { dayShort, hoursUntil, parse, role, spanText, time, today } from "@/lib/missions";

/** stage de cada inscrito: "inscrita" (ainda sem marca), "concluiu", "presente" ou "faltou". */
export const MARKS = [["concluiu", "Concluiu"], ["presente", "Só veio"], ["faltou", "Faltou"]];
export const markName = (stage) => MARKS.find(([id]) => id === stage)?.[1] || "Sem marca";
export const begun = (t) => hoursUntil(t) <= 0;
export const over = (t) => hoursUntil(t) + t.hours <= 0;
export const leftOf = (t) => Math.max(0, t.seats - t.people.length);
export const unmarked = (t) => t.people.filter((p) => p.stage === "inscrita").length;
export const stages = (t) => t.people.reduce((r, p) => ({ ...r, [p.stage]: (r[p.stage] || 0) + 1 }), {});
/** Terminou e falta dizer quem veio: é o que a fila conta. */
export const toMark = (t) => !t.canceled && over(t) && unmarked(t) > 0;
export const tabOf = (t) => (toMark(t) ? "marcar" : t.canceled || over(t) ? "passadas" : "proximas");
export const classWhen = (t) => `${dayShort(t.date)}, ${time(t)}`;
/** Pode mudar o dia e a hora só antes de começar; o resto, até terminar. */
export const canEdit = (t) => !t.canceled && !over(t);
export const freesText = (t) => (t.curso ? `Libera ${role(t.curso)?.name || "a função"}` : "Não libera função");
export const LIMITS = { hours: [0.5, 12], seats: [1, 500], name: 60, place: 200 };
/** { campo: o que falta }, vazio quando está tudo certo. `started`: a turma já começou, e o dia não muda mais. */
export function classErrors(t, { started = false } = {}) {
  const e = {}, [min, max] = LIMITS.hours, [few, many] = LIMITS.seats;
  if (!t.name.trim()) e.name = "Dê um nome para a turma.";
  if (!t.place.trim()) e.place = "Diga o endereço.";
  if (!t.date) e.date = "Escolha o dia.";
  else if (!started && (t.date < today() || hoursUntil(t) <= 0)) e.date = "Escolha um dia e uma hora que ainda não passaram.";
  if (!(t.hours >= min && t.hours <= max)) e.hours = `A turma dura de ${spanText(min)} a ${spanText(max)}.`;
  if (!Number.isInteger(t.seats) || t.seats < few || t.seats > many) e.seats = `De ${few} a ${many} lugares.`;
  return e;
}
/** Mudou algo que quem se inscreveu precisa saber? Devolve o que mudou, em palavras. */
export function movedText(a, b) {
  const when = ["date", "start", "hours"].some((k) => a[k] !== b[k]), where = a.place.trim() !== b.place.trim();
  return when && where ? "o dia ou o horário e o lugar" : when ? "o dia ou o horário" : where ? "o lugar" : "";
}
/** Quem ganha e quem perde o certificado com as marcas novas. marks: { conta: stage }. */
export const certified = (people, marks) => people.reduce((r, p) => { const was = p.stage === "concluiu", is = (marks[p.conta] ?? p.stage) === "concluiu"; return { on: r.on + (is && !was), off: r.off + (was && !is) }; }, { on: 0, off: 0 });
export const monthDay = (day) => parse(day).toLocaleDateString("pt-BR", { day: "numeric", month: "long" });
