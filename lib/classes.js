/**
 * Turmas presenciais: lugares, a inscrição da pessoa e o prazo dela. Só contas; quem guarda é services/classes.js.
 * turma: { id, name, text, curso, place, how, when, date, start, hours, seats, canceled, reason, changedAt, people: [{ id, name, stage, on, ruleVersion }] }
 * stage: null (inscrita), "presente", "concluiu" ou "faltou". Sem `date`, a turma antiga só tem o texto de `when`, e ninguém se inscreve.
 */
import { dayShort, hoursUntil, hourText, iso, overlaps, parse, time } from "@/lib/missions";

const ME = "voce";
export const meIn = (t) => t.people.find((p) => p.id === ME);
export const leftIn = (t) => Math.max(0, t.seats - t.people.length);
export const whenOf = (t) => (t.date ? `${dayShort(t.date)}, ${time(t)}` : t.when || "Ainda sem dia marcado");
export const started = (t) => !!t.date && hoursUntil(t) <= 0;
export const ended = (t) => !!t.date && hoursUntil(t) + t.hours <= 0;
/** Quantas horas antes do começo dá para sair. `until`: a regra do dia da inscrição. Se a turma mudou de dia depois, é até o começo. */
export const leaveHours = (t, me, until) => (t.changedAt && t.changedAt > (me.at || "") ? 0 : until);
export const canLeave = (t, me, until) => !me.stage && !started(t) && (t.canceled || hoursUntil(t) >= leaveHours(t, me, until));
/** "sex, 26/12, 9h", para o meio de uma frase. */
export function leaveBy(t, me, until) {
  const d = parse(t.date);
  d.setMinutes(Math.round((t.start - leaveHours(t, me, until)) * 60));
  return `${dayShort(iso(d)).toLowerCase()}, ${hourText(d.getHours() + d.getMinutes() / 60)}`;
}
/** A turma da pessoa que bate com este horário: serve para missão e para outra turma. list: settings.turmas. */
export const classAt = (x, list) => (list || []).find((t) => t.id !== x.id && t.date && !t.canceled && meIn(t) && overlaps(t, x));
export const saysClass = (t) => `${t.name}, ${time(t)}`;
/** As da pessoa primeiro, depois as que vêm, por dia. As sem data ficam no fim; canceladas e passadas, só as dela. */
export const shown = (list) => list.filter((t) => meIn(t) || (!t.canceled && !ended(t)))
  .sort((a, b) => !!meIn(b) - !!meIn(a) || !a.date - !b.date || (ended(a) - ended(b)) || a.date.localeCompare(b.date) || a.start - b.start);
/** As que ainda vão acontecer, para a agenda. */
export const myClasses = (list) => (list || []).filter((t) => t.date && !t.canceled && !ended(t) && meIn(t)).sort((a, b) => a.date.localeCompare(b.date) || a.start - b.start);
