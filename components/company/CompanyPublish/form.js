/** O formulário da missão: valores iniciais, conferência e textos. Rascunho e modelo antigos passam por clean(). */
import { plural, roleOpen } from "@/lib/company";
import { addDays, dayName, nextDay, role, time } from "@/lib/missions";
import { BONUS, BOOK_AHEAD, HOURS_MAX, HOURS_MIN, MIN_RATING, PERKS, SEALS, SEATS_MAX, sealName } from "@/lib/rules";
import { courseName } from "@/components/company/PersonSheet/PersonSheet";
import { TRAININGS } from "@/components/worker/WorkerTraining/WorkerTraining";

export const MAX_TEXT = 300;
export const MODELS_MAX = 100;
const LAST_START = 23.5;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

const half = (v, min, max, spare) => (Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v * 2) / 2)) : spare);
const only = (list, known) => known.filter((id) => (Array.isArray(list) ? list : []).includes(id));
/** Sempre os mesmos campos, na mesma ordem e com valores que existem. */
export const clean = (f = {}) => ({
  roleId: role(f.roleId) ? f.roleId : "", unit: f.unit || "", days: (Array.isArray(f.days) ? f.days : []).filter((d) => DAY.test(d)),
  start: half(f.start, 0, LAST_START, 8), hours: half(f.hours, HOURS_MIN, HOURS_MAX, 4), seats: Math.min(SEATS_MAX, Math.max(1, Math.round(f.seats) || 1)),
  notes: String(f.notes || "").slice(0, MAX_TEXT), contact: f.contact || "",
  rating: MIN_RATING.includes(f.rating) ? f.rating : 0, trainings: only(f.trainings, TRAININGS.map((t) => t.id)), seal: SEALS.some((s) => s.id === f.seal) ? f.seal : "",
  perks: only(f.perks, PERKS.map(([id]) => id)), bonus: BONUS.includes(f.bonus) ? f.bonus : 0,
});
/** Repetir uma missão: tudo, menos os dias e o recado. */
export const fromMission = (m) => clean({ ...m.needs, roleId: m.role, unit: m.unitId || m.unit, start: m.start, hours: m.hours, seats: m.seats, perks: m.perks, bonus: m.bonus });
/**
 * O que veio de um rascunho, de um modelo ou de outra missão pode não valer mais: a função foi desligada, a unidade saiu.
 * Devolve o formulário que dá para publicar e o que contar à pessoa em cada parte.
 */
export function settle(form, units) {
  const notes = {};
  const next = { ...form };
  if (form.roleId && !roleOpen(form.roleId)) { next.roleId = ""; notes.funcao = `${role(form.roleId).name} não recebe missões novas. Escolha outra função.`; }
  if (!units.some((u) => u.id === form.unit)) {
    // Com mais de uma, quem publica escolhe: ninguém manda gente para um lugar que não viu.
    const lost = form.unit && units.length > 1;
    next.unit = lost ? "" : units[0]?.id || "";
    if (lost) notes.onde = "A unidade de antes não está na sua lista. Escolha onde vai ser.";
  }
  return [next, notes];
}
/** Só o que se repete: dias ficam de fora. */
export const shape = ({ days, ...rest }) => rest;
export const same = (a, b) => JSON.stringify(shape(clean(a))) === JSON.stringify(shape(clean(b)));

/** Requisitos que a empresa somou aos da função; null se nenhum. */
export function needsOf({ roleId, rating, trainings, seal }) {
  const r = role(roleId);
  const needs = { rating, trainings: trainings.filter((id) => !(r?.training && id === roleId)), seal: seal === r?.seal ? "" : seal };
  return needs.rating || needs.trainings.length || needs.seal ? needs : null;
}
const grade = (n) => n.toLocaleString("pt-BR");
export const ratingText = (n) => (n ? `${grade(n)} ou mais` : "Qualquer");
/** Tudo o que a pessoa precisa ter: o da função e o que a empresa pediu. */
export function needsList(roleId, needs) {
  const r = role(roleId);
  return [
    ...(needs?.rating ? [`Nota ${ratingText(needs.rating)}`] : []),
    ...[...(r?.training ? [roleId] : []), ...(needs?.trainings || [])].map((id) => `Curso: ${courseName(id)}`),
    ...[r?.seal, needs?.seal].filter(Boolean).map((id) => `Conquista ${sealName(id)}`),
  ];
}
/** later: os dias que ainda não abriram para as pessoas. */
export function opensText(later, total) {
  if (!later.length) return "";
  const first = dayName(addDays(later[0], -BOOK_AHEAD)).toLowerCase();
  const gap = plural(BOOK_AHEAD, "dia", "dias");
  const before = `${gap} antes de cada dia`;
  if (total === 1) return `A missão abre para as pessoas ${first}, ${gap} antes.`;
  return later.length === total ? `As missões abrem para as pessoas ${before}. A primeira, ${first}.` : `${later.length === 1 ? "Uma das missões ainda não abre" : `${later.length} missões ainda não abrem`} para as pessoas: cada uma abre ${gap} antes.`;
}
/** "22h às 4h do dia seguinte" */
export const hoursText = (m) => `${time(m)}${nextDay(m) ? " do dia seguinte" : ""}`;
