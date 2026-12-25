/** Como a área do autônomo fala de horários, endereço e extras da missão. Só texto: as regras vêm de lib/rules.js. */
import { agreed, dayShort, hourText, hoursUntil, iso, nextDay, parse, role, time } from "@/lib/missions";
import { CHECKIN_FROM, CONFIRM_FROM, perkName } from "@/lib/rules";
import { clashOf, issueOf, lowRating, missingSeal, needsMe, needsTraining, qualifies, tileNote } from "@/lib/worker";
import { ME } from "@/services/missions";

/** "22h às 4h do dia seguinte". */
export const fullTime = (m) => `${time(m)}${nextDay(m) ? " do dia seguinte" : ""}`;
/** Dia e hora de um momento, contado em horas a partir do início: moment(m, -2) → "hoje, às 15h30". */
export function moment(m, from) {
  const d = new Date(parse(m.date).getTime() + Math.round((m.start + from) * 60) * 6e4);
  return `${dayShort(iso(d)).toLowerCase()}, às ${hourText(d.getHours() + d.getMinutes() / 60)}`;
}
/** Hora registrada. Quem entra um pouco antes da meia-noite tem hora negativa em relação ao dia da missão. */
export const hourAt = (h) => hourText(h + 24);
export const mapUrl = (m) => `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent([m.place, m.address || m.unit].filter(Boolean).join(", "))}`;
/** "Adicional de 20%. Refeição e mais 1": sempre curto, para caber no cartão. */
export function extrasText({ bonus, perks = [] }) {
  const [first, ...rest] = perks.map(perkName);
  const gifts = first && (rest.length ? `${first} e mais ${rest.length}` : first);
  return [bonus > 0 && `Adicional de ${bonus}%`, gifts].filter(Boolean).join(". ");
}
/** 22.5 → "22h30"; 22 → "22". Para somas, que passam de um dia. */
export const sumText = (h) => { const min = Math.round(h * 60); return `${Math.floor(min / 60)}${min % 60 ? `h${String(min % 60).padStart(2, "0")}` : ""}`; };

/** Quanto falta para o fim combinado com esta pessoa; negativo se já passou. */
export const leftOf = (m, me) => hoursUntil(m) + agreed(m, me);
export const canConfirm = (m, me) => me?.status === "reservada" && !m.canceled && hoursUntil(m) <= CONFIRM_FROM;
/** O check-in abre pouco antes do início e vale até o fim da missão. */
export const canCheckIn = (m, me) => me?.status === "confirmada" && !m.canceled && hoursUntil(m) <= CHECKIN_FROM && leftOf(m, me) > 0;
export const extraAsked = (m, me) => me?.extra?.stage === "pedida" && !m.canceled && ["reservada", "confirmada", "presente"].includes(me.status) && leftOf(m, me) > 0;
/** Problema da missão. Quem não fez o check-in até o fim já pode informar os horários, sem esperar o prazo do check-out. */
export const problemOf = (m, me) => issueOf(m, me) || (me?.status === "confirmada" && !m.canceled && leftOf(m, me) <= 0 ? { kind: "entrada" } : null);
/** Só a pessoa pode resolver: horários que faltam, presença ou hora extra. */
export const urgent = (m, me) => needsMe(problemOf(m, me)) || (!problemOf(m, me) && (canConfirm(m, me) || extraAsked(m, me)));
/** Perdeu o lugar por não confirmar, e a missão ainda não acabou. */
export const lostSeat = (m) => !!m.lost?.includes(ME) && !m.canceled && hoursUntil(m) + m.hours > 0 && !m.people.some((p) => p.id === ME);
/** Missão da pessoa que bate com esta já com a hora extra. */
export const extraClash = (m, me, missions) => clashOf({ ...m, hours: m.hours + me.extra.hours }, missions);
/** Aviso curto do cartão: primeiro o que impede a reserva, depois o que ajuda a escolher. */
export function noteOf(m, data, waiting = []) {
  const { missions, worker } = data;
  if (m.people.length >= m.seats) return waiting.includes(m.id) ? "Aviso ligado" : "Lotada";
  if (needsTraining(m, worker.trainings)) return "Pede treinamento";
  if (missingSeal(m, data)) return "Pede conquista";
  if (lowRating(m, data)) return `Pede nota ${m.needs.rating.toLocaleString("pt-BR")}`;
  return tileNote(m, missions, worker.trainings);
}
/** Nada impede a pessoa de reservar esta vaga aberta? */
export const reachable = (m, data) => qualifies(m, data) && !clashOf(m, data.missions);
export const nameOf = (m) => `${role(m.role).name}, ${m.place}`;
