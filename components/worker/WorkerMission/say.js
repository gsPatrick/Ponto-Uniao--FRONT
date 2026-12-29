/** Como a área do autônomo fala de horários, endereço e extras da missão. Só texto: as regras vêm de lib/rules.js. */
import { agreed, dayShort, fullTime, hourText, hoursUntil, iso, parse, role, ruleOf, shortDate, time } from "@/lib/missions";
import { needsShirt, noShirtToBook, notOpenYet, opensOn, rowLimit, termOf } from "@/lib/booking";
import { horas } from "@/lib/regras-texto/escrever";
import { classAt } from "@/lib/classes";
import { perkNames } from "@/lib/perks";
import { clashOf, issueOf, lowRating, missingSeal, needsMe, needsTraining, qualifies, reviewOf, tileNote } from "@/lib/worker";
import { ME } from "@/services/missions";
import { rulesOf } from "@/services/rules";

/** "22h às 4h do dia seguinte". */
export { fullTime };
/** Dia e hora de um momento, contado em horas a partir do início: moment(m, -2) → "hoje, às 15h30". */
export function moment(m, from) {
  const d = new Date(parse(m.date).getTime() + Math.round((m.start + from) * 60) * 6e4);
  return `${dayShort(iso(d)).toLowerCase()}, às ${hourText(d.getHours() + d.getMinutes() / 60)}`;
}
/** Hora registrada. Quem entra um pouco antes da meia-noite tem hora negativa em relação ao dia da missão. */
export const hourAt = (h) => hourText(h + 24);
export const mapUrl = (m) => `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent([m.place, m.address || m.unit].filter(Boolean).join(", "))}`;
/** "Adicional de 20%. Refeição e mais 1": sempre curto, para caber no cartão. */
export function extrasText(m) {
  const { bonus } = m, [first, ...rest] = perkNames(m);
  const gifts = first && (rest.length ? `${first} e mais ${rest.length}` : first);
  return [bonus > 0 && `Adicional de ${bonus}%`, gifts].filter(Boolean).join(". ");
}
/** 22.5 → "22h30"; 22 → "22". Para somas, que passam de um dia. */
export const sumText = (h) => { const min = Math.round(h * 60); return `${Math.floor(min / 60)}${min % 60 ? `h${String(min % 60).padStart(2, "0")}` : ""}`; };

/** Quanto falta para o fim combinado com esta pessoa; negativo se já passou. */
export const leftOf = (m, me) => hoursUntil(m) + agreed(m, me);
export const canConfirm = (m, me) => me?.status === "reservada" && !m.canceled && hoursUntil(m) <= termOf(me, "CONFIRM_FROM", m.role);
/** O check-in abre pouco antes do início e vale até o fim da missão. */
export const canCheckIn = (m, me) => me?.status === "confirmada" && !m.canceled && hoursUntil(m) <= ruleOf(m, "CHECKIN_FROM") && leftOf(m, me) > 0;
/** Falta a camiseta: a equipe ainda não marcou que a pessoa recebeu. Vale a regra da reserva. */
export const noShirt = (m, me, settings) => ["reservada", "confirmada"].includes(me?.status) && !m.canceled && !settings.camisetaEm && !!(me.rules ? me.rules.SHIRT_REQUIRED : needsShirt(rulesOf(me.ruleVersion, m.role)));
export const extraAsked = (m, me) => me?.extra?.stage === "pedida" && !m.canceled && ["reservada", "confirmada", "presente"].includes(me.status) && leftOf(m, me) > 0;
/** Problema da missão. Quem não fez o check-in até o fim já pode informar os horários, sem esperar o prazo do check-out. */
export const problemOf = (m, me) => issueOf(m, me) || (me?.status === "confirmada" && !m.canceled && leftOf(m, me) <= 0 ? { kind: "entrada" } : null);
/** Só a pessoa pode resolver: horários que faltam, presença ou hora extra. */
export const urgent = (m, me) => needsMe(problemOf(m, me)) || (!problemOf(m, me) && (canConfirm(m, me) || extraAsked(m, me)));
/** Perdeu o lugar por não confirmar, e a missão ainda não acabou. */
export const lostSeat = (m) => !!m.lost?.includes(ME) && !m.canceled && hoursUntil(m) + m.hours > 0 && !m.people.some((p) => p.id === ME);
/** Missão da pessoa que bate com esta já com a hora extra. */
export const extraClash = (m, me, missions) => clashOf({ ...m, hours: m.hours + me.extra.hours }, missions);
/** O fim da frase "você perde o lugar", com as horas da regra desta reserva. */
export const unconfirmedText = (m, me) => { const n = termOf(me, "PAUSE_UNCONFIRMED", m.role); return n ? ` e fica ${horas(n)} sem reservar` : ""; };
/** Aviso curto do cartão: primeiro o que impede a reserva, depois o que ajuda a escolher. */
export function noteOf(m, data, s) {
  const { missions, worker } = data;
  const waiting = s?.aviseMe || [];
  if (notOpenYet(m)) return `Abre em ${shortDate(opensOn(m))}`;
  if (m.people.length >= m.seats) return waiting.includes(m.id) ? "Aviso ligado" : "Lotada";
  // O documento vale para todas: repetir em cada cartão seria ruído, e o detalhe explica.
  if (s && reviewOf(m, data, s)?.kind === "carteira") return "Carteira em análise";
  if (needsTraining(m, worker.trainings)) return "Pede treinamento";
  if (missingSeal(m, data)) return "Pede conquista";
  if (lowRating(m, data)) return `Pede nota ${m.needs.rating.toLocaleString("pt-BR")}`;
  if (s && classAt(m, s.turmas)) return "Horário ocupado";
  if (!clashOf(m, missions) && rowLimit(m, missions, ME)) return "Limite nesta loja";
  return tileNote(m, missions, worker.trainings);
}
/** Nada impede a pessoa de reservar esta missão aberta? */
export const reachable = (m, data, s) => qualifies(m, data) && !(s && reviewOf(m, data, s)) && !(s && noShirtToBook(m, s)) && !notOpenYet(m) && !clashOf(m, data.missions) && !(s && classAt(m, s.turmas)) && !rowLimit(m, data.missions, ME);
export const nameOf = (m) => `${role(m.role).name}, ${m.place}`;
