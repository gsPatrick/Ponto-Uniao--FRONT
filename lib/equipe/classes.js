/** Turmas presenciais. A situação sai do dia, dos lugares e do que a equipe já marcou. Mesmo formato da API: start e hours em horas. */
import { hoursUntil, parse, today } from "@/lib/missions";

/** stage de cada inscrito: null (ainda não marcado), "presente", "concluiu" ou "faltou". */
export const MARKS = [["presente", "Veio"], ["concluiu", "Concluiu"], ["faltou", "Faltou"]];
const cap = (s) => s[0].toUpperCase() + s.slice(1);
export const hourText = (h) => { const min = Math.round((h % 1) * 60); return `${Math.floor(h)}h${min ? String(min).padStart(2, "0") : ""}`; };
export const classWhen = (t) => (t.date ? `${cap(parse(t.date).toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit" }).replace(".", ""))}, ${hourText(t.start)} às ${hourText(t.start + t.hours)}` : t.when || "Sem dia marcado");
/** A chamada abre quando a turma começa, como na API. */
export const canMark = (t) => !t.canceled && !!t.date && hoursUntil(t) <= 0;
const over = (t) => hoursUntil(t) + t.hours <= 0;
export function classState(t) {
  const say = (id, tone, text) => ({ id, tag: [tone, text] });
  if (t.canceled) return say("cancelada", "bad", "Cancelada");
  if (!t.date) return say("aberta", "wait", "Falta o dia");
  if (canMark(t) && t.people.some((p) => !p.stage)) return say("marcar", "wait", "Para marcar");
  if (canMark(t) && over(t)) return say("feita", "ok", "Concluída");
  if (canMark(t)) return say("marcar", "wait", "Acontecendo");
  const left = t.seats - t.people.length;
  return left > 0 ? say("aberta", "soft", left === 1 ? "Resta 1 lugar" : `Restam ${left} lugares`) : say("aberta", "ok", "Esgotado");
}
/** O primeiro campo errado, em palavras. Menos lugares do que inscritos pode: ninguém sai, só fecham novas inscrições. */
export function checkClass(t) {
  if (!t.name.trim()) return "Escreva o nome do curso.";
  if (!t.date || t.date < today() || hoursUntil(t) <= 0) return "Escolha um dia e uma hora que ainda não passaram.";
  if (!(t.hours > 0)) return "A hora de terminar precisa ser depois da hora de começar.";
  if (t.hours < 0.5 || t.hours > 12) return "A turma dura de meia hora a 12 horas.";
  if (!t.place.trim()) return "Escreva o endereço.";
  if (!Number.isInteger(t.seats) || t.seats < 1 || t.seats > 500) return "Use de 1 a 500 lugares.";
  return "";
}
/** Quem ganha e quem perde a certificação com as marcas novas. */
export const certified = (list, marks) => list.reduce((r, p) => { const was = p.stage === "concluiu", is = (p.id in marks ? marks[p.id] : p.stage) === "concluiu"; return { on: r.on + (is && !was), off: r.off + (was && !is) }; }, { on: 0, off: 0 });
