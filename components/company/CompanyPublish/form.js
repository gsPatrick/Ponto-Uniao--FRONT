/** O formulário da missão: valores iniciais, conferência e textos. Rascunho e modelo antigos passam por clean(). */
import { plural, roleOpen } from "@/lib/company";
import { addDays, dayName, fullTime, known, role } from "@/lib/missions";
import { partOn } from "@/lib/parts";
import { perksNow } from "@/lib/perks";
import { SEALS, sealName } from "@/lib/rules";
import { baseOf, rateNote, rateOf } from "@/lib/rate";
import { rulesFor } from "@/services/rules";
import { courseName } from "@/components/company/PersonSheet/PersonSheet";
import { trainingsNow } from "@/components/worker/WorkerTraining/WorkerTraining";

export const MAX_TEXT = 300;
export const MODELS_MAX = 100;
const LAST_START = 23.5;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

const half = (v, min, max, spare) => (Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v * 2) / 2)) : spare);
const only = (list, known) => known.filter((id) => (Array.isArray(list) ? list : []).includes(id));
/** Sempre os mesmos campos, na mesma ordem e com valores que existem para a função escolhida. rate: o valor da hora que a empresa escreveu; 0 é o da tabela. */
export function clean(f = {}) {
  const { BONUS, HOURS_MAX, HOURS_MIN, MIN_RATING, SEATS_MAX } = rulesFor(f.roleId);
  return {
    roleId: known(f.roleId) ? f.roleId : "", unit: f.unit || "", days: (Array.isArray(f.days) ? f.days : []).filter((d) => DAY.test(d)),
    start: half(f.start, 0, LAST_START, 8), hours: half(f.hours, HOURS_MIN, HOURS_MAX, 4), seats: Math.min(SEATS_MAX, Math.max(1, Math.round(f.seats) || 1)),
    notes: String(f.notes || "").slice(0, MAX_TEXT), contact: f.contact || "",
    rating: MIN_RATING.includes(f.rating) ? f.rating : 0, trainings: partOn("cursos") ? only(f.trainings, trainingsNow().map((t) => t.id)) : [], seal: SEALS.some((s) => s.id === f.seal) ? f.seal : "",
    perks: only(f.perks, perksNow().map(([id]) => id)), bonus: BONUS.includes(f.bonus) ? f.bonus : 0, rate: Number.isFinite(f.rate) && f.rate > 0 ? f.rate : 0,
  };
}
/** Repetir uma missão: tudo, menos os dias e o recado. */
export const fromMission = (m) => ({ ...m.needs, roleId: m.role, unit: m.unitId || m.unit, start: m.start, hours: m.hours, seats: m.seats, perks: m.perks, bonus: m.bonus, rate: m.rateKind && m.rateKind !== "fixo" ? baseOf(m) : 0 });
/**
 * O que veio de um rascunho, de um modelo, de outra missão ou de outra função pode não valer mais: a função foi desligada, a unidade saiu.
 * form: como veio, ainda sem clean(). was: o valor da hora daquela vez, para avisar se mudou.
 * Devolve o formulário que dá para publicar e o que contar à pessoa em cada parte.
 */
export function settle(form, units, was = 0) {
  const notes = {};
  const next = clean(form);
  if (form.roleId && role(form.roleId) && !roleOpen(form.roleId)) { next.roleId = ""; notes.funcao = `${role(form.roleId).name} não recebe missões novas. Escolha outra função.`; }
  // Cada função pode ter o próprio limite de horas e de pessoas.
  if (["hours", "seats"].some((k) => form[k] !== undefined && next[k] !== form[k])) notes.horario = "Mudamos o horário ou o número de pessoas para caber no que a função aceita. Confira.";
  if (!units.some((u) => u.id === form.unit)) {
    // Com mais de uma, quem publica escolhe: ninguém manda gente para um lugar que não viu.
    const lost = form.unit && units.length > 1;
    next.unit = lost ? "" : units[0]?.id || "";
    if (lost) notes.onde = "A unidade de antes não está na sua lista. Escolha onde vai ser.";
  }
  const changed = next.roleId && rateNote(next.roleId, next.rate, was);
  if (changed) { notes.valor = changed; next.rate = next.rate && rateOf(next.roleId, next.rate).rate; }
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
export function opensText(later, total, ahead) {
  if (!later.length) return "";
  const first = dayName(addDays(later[0], -ahead)).toLowerCase();
  const gap = plural(ahead, "dia", "dias");
  const before = `${gap} antes de cada dia`;
  if (total === 1) return `A missão abre para as pessoas ${first}, ${gap} antes.`;
  return later.length === total ? `As missões abrem para as pessoas ${before}. A primeira, ${first}.` : `${later.length === 1 ? "Uma das missões ainda não abre" : `${later.length} missões ainda não abrem`} para as pessoas: cada uma abre ${gap} antes.`;
}
export { fullTime as hoursText };
