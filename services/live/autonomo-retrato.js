/** O que o retrato do autônomo ganha antes de chegar às telas: as turmas no formato delas e o extrato inteiro. */
import { firstPage, next, pagesOf } from "@/services/live/endereco";
import { resource } from "@/services/live/espiar";

const ME = "voce";
/** A API diz os lugares livres e a inscrição da pessoa, nunca quem mais está na turma. A tela conta pessoas: as outras entram sem nome. */
export function classOf(t, name = "") {
  if (Array.isArray(t.people)) return t;
  const { mine, left, ...rest } = t, taken = Math.max(0, (t.seats || 0) - (left ?? 0) - (mine ? 1 : 0));
  const me = mine && { id: ME, name, stage: mine.stage === "inscrita" ? null : mine.stage, on: mine.on, at: typeof mine.at === "string" ? mine.at : "", ruleVersion: mine.ruleVersion };
  return { ...rest, people: [...(me ? [me] : []), ...Array.from({ length: taken }, (_, i) => ({ id: `lugar-${i}`, name: "", stage: null, on: "" }))] };
}
/** A base traz os Pix dos últimos 60 dias; o resto vem do extrato, só nas telas que mostram tudo. */
const MOST = 10, LONG = ["ganhos", "documentos", "missoes"].map((p) => `/autonomo/${p}`);
const EXTRACT = resource((at) => `/autonomo/ganhos/extrato?limite=100${next(at)}`);
const byDay = (a, b) => String(a.date).localeCompare(String(b.date));
function money(s) {
  if (typeof window === "undefined" || !LONG.includes(window.location.pathname)) return {};
  const have = new Set([...s.paid, ...s.advances].map((p) => p.id)), old = pagesOf(EXTRACT, MOST).filter((p) => !have.has(p.id));
  if (!old.length) return {};
  return { paid: [...old.filter((p) => !p.early), ...s.paid].sort(byDay), advances: [...old.filter((p) => p.early), ...s.advances].sort(byDay) };
}
export const complete = (s) => ({ ...s, ...money(s), settings: { ...s.settings, turmas: (Array.isArray(s.settings.turmas) ? s.settings.turmas : []).filter(Boolean).map((t) => classOf(t, s.worker.name)) } });
export const longScreens = Object.fromEntries(LONG.map((p) => [p, [firstPage(EXTRACT)]]));
