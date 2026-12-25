/** Papéis que o sistema gera: comprovantes, faturas e aceites. Cada um vira páginas para ver e baixar. */
import { page, head, field, text } from "@/lib/samples";
import { LEGAL_DATE, LEGAL_VERSION } from "@/lib/legal/meta";

const W = 800;
const H = 1100;
const LINE = 62;
const cut = (t, n) => (t.length > n ? `${t.slice(0, n - 1)}…` : t);
const end = (y, t) => text(W - 50, y, 24, t, 700).replace("<text", '<text text-anchor="end"');

/** fields: até seis [nome, valor]; rows: [texto, valor]. */
export function paper({ title, fields, rows }) {
  const top = 200 + Math.ceil(fields.length / 2) * 100;
  const room = Math.floor((H - 80 - top) / LINE) + 1; // linhas que cabem antes do rodapé
  const parts = [];
  for (let i = 0; i < Math.max(1, rows.length); i += room) parts.push(rows.slice(i, i + room));
  return parts.map((part, n) => page(parts.length > 1 ? `Página ${n + 1}` : "Página", W, H, head(W, cut(title, 34))
    + fields.map(([k, v], i) => field(50 + (i % 2) * 370, 190 + Math.floor(i / 2) * 100, k, v, 340)).join("")
    + part.map(([left, right = ""], i) => `<rect x="50" y="${top + i * LINE - 34}" width="${W - 100}" height="1.5" fill="#c9d5f5"/>` + text(50, top + i * LINE, 22, cut(left, right ? 46 : 62)) + end(top + i * LINE, right)).join("")
    + text(50, H - 50, 20, "Demonstração do Ponto União, sem valor legal ou fiscal.")));
}

const wrap = (t, max) => t.split(" ").reduce((lines, w) => { const last = lines.at(-1); return `${last} ${w}`.length > max ? [...lines, w] : [...lines.slice(0, -1), `${last} ${w}`.trim()]; }, [""]);
/** Comprovante de que a conta aceitou um texto legal, com o resumo dele. on: dia do aceite; by: quem aceitou pela empresa. */
export const acceptance = (doc, name, { on, by, version = LEGAL_VERSION } = {}) => paper({
  title: "Comprovante de aceite", fields: [["Texto", doc.title], ["Versão", version], ["Conta", name], on ? ["Aceito em", on] : ["Data do texto", version === LEGAL_VERSION ? LEGAL_DATE : "Versão anterior"], ...(by ? [["Aceito por", by]] : [])],
  rows: doc.summary.flatMap((s) => wrap(s, 60).map((l) => [l])),
});
