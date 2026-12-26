/** O valor da hora antes do adicional: quem decide é a tabela da função ou a empresa. A mesma conta de empresa-missoes/valor-da-hora.service.js, na API. */
import { known, role } from "@/lib/missions";
import { brl } from "@/lib/themes";
import { rulesFor } from "@/services/rules";

const cents = (n) => Math.round(n * 100) / 100;
export const byHour = (n) => `${brl(n)} por hora`;
/** { kind, table, min, max }. min e max são null quando não há. */
export function rateRange(roleId, values = rulesFor(roleId)) {
  const table = (values.ROLES?.find((r) => r.id === roleId) ?? role(roleId)).rate, { RATE_KIND: kind, RATE_MIN: min, RATE_MAX: max } = values;
  if (kind === "fixo") return { kind, table, min: null, max: null };
  return { kind, table, min: kind === "minimo" ? table : min || null, max: max || null };
}
/** wanted: o que a empresa escreveu; 0 é o da tabela. Com erro, `rate` é o mais perto que a regra aceita. No fixo, vale sempre a tabela. */
export function rateOf(roleId, wanted, values) {
  const range = rateRange(roleId, values), { kind, table, min, max } = range;
  if (kind === "fixo" || wanted === 0 || wanted === undefined || wanted === table) return { ...range, rate: table, error: "" };
  if (!Number.isFinite(wanted)) return { ...range, rate: table, error: "Digite o valor da hora." };
  if (min !== null && wanted < min) return { ...range, rate: min, error: `O valor mínimo desta função é ${byHour(min)}.` };
  if (max !== null && wanted > max) return { ...range, rate: max, error: `O valor máximo desta função é ${byHour(max)}.` };
  return { ...range, rate: wanted, error: "" };
}
/** A missão que serve de exemplo pode ter nascido com outro valor. was: o daquela vez, sem o adicional. */
export function rateNote(roleId, wanted, was) {
  if (!was || !known(roleId)) return "";
  const { rate } = rateOf(roleId, wanted);
  return rate === was ? "" : `O valor da hora mudou de ${brl(was)} para ${brl(rate)}.`;
}
/** O valor sem o adicional. A missão antiga não guardou: vem da conta ao contrário. */
export const baseOf = (m) => m.baseRate ?? cents(m.rate / (1 + (m.bonus || 0) / 100));
/** "20,50" → 20.5. Com mais de duas casas ou letra, NaN. */
export function readRate(text) {
  const t = text.trim().replace(/^R\$\s*/, "");
  return /^\d{1,4}([.,]\d{1,2})?$/.test(t) ? Number(t.replace(",", ".")) : NaN;
}
