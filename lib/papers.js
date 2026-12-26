/**
 * Papéis que o sistema gera: comprovantes, faturas e aceites. Cada um vira páginas para ver e baixar.
 * Quem assina, título, observação e rodapé vêm do painel, com o que valia quando o papel nasceu. O que está vazio some.
 */
import { LIVE } from "@/lib/api";
import { LEGAL_DATE, LEGAL_VERSION } from "@/lib/legal/meta";
import { cnpjEscrito, contatoEscrito } from "@/lib/regras-texto/escrever";
import { page, head, field, text, widthOf, wrap } from "@/lib/samples";
import { configAt } from "@/services/config";

const [W, H, LEFT, UTIL, LINE, MORE, ROW] = [800, 1100, 50, 700, 62, 26, 108];
const VALUE = 215; // cabe "R$ 99.999.999,99"
const FIRST = "2000-01-01";
const end = (y, t) => text(W - LEFT, y, 24, t, 700).replace("<text", '<text text-anchor="end"');
const fill = (t, data) => t.replace(/\{([a-z]+)\}/g, (all, k) => data[k] ?? all);

/** { titulo, observacao, rodape, contato, emissor }, como a API manda em `papel`. when: o dia em que o papel nasceu; sem ele, agora. */
export function signature(kind, when, data = {}) {
  const { empresa, contatos, papeis } = configAt(when), contato = contatoEscrito(contatos);
  return {
    titulo: fill(papeis[kind].titulo, data), observacao: papeis[kind].observacao, rodape: empresa.papel, contato: contato && `Fale com a gente ${contato}.`,
    emissor: { razao: empresa.razao, cnpj: cnpjEscrito(empresa.cnpj), endereco: empresa.endereco },
  };
}
/** kind: qual papel. data: o que entra no título, como { mes }. signed: o bloco `papel` da API, que vale mais. fields: [nome, valor]; vazio some. rows: [texto, valor]. */
export function paper({ kind, when, data, signed, fields, rows }) {
  const { titulo, observacao, rodape, contato, emissor: e = {} } = signed ?? signature(kind, when, data);
  const issuer = [e.razao, e.cnpj && `CNPJ ${e.cnpj}`, e.endereco].filter(Boolean).flatMap((t) => wrap(t, UTIL, 18).map((l) => [l, t === e.razao ? 700 : 400]));
  const foot = [rodape, contato].filter(Boolean).flatMap((t) => wrap(t, UTIL, 18)), limit = H - 44 - foot.length * 22;
  const full = fields.filter(([, v]) => v), start = 190 + (issuer.length ? issuer.length * 24 + 16 : 0);
  const size = Math.min(34, Math.floor((34 * 640) / widthOf(titulo, 34)));
  const top = issuer.map(([t, weight], i) => text(LEFT, 158 + i * 24, 18, t, weight)).join("") + full.map(([k, v], i) => field(LEFT + (i % 2) * 370, start + Math.floor(i / 2) * ROW, k, v, 340)).join("");
  const parts = [top];
  let y = start + Math.ceil(full.length / 2) * ROW + 6;
  const put = (height, draw) => { if (y + height > limit) { parts.push(""); y = 190; } parts[parts.length - 1] += draw(); y += height; };
  for (const [left, right = ""] of rows) {
    const lines = wrap(left, right ? UTIL - VALUE : UTIL, 22);
    put(LINE + (lines.length - 1) * MORE, () => `<rect x="${LEFT}" y="${y - 34}" width="${UTIL}" height="1.5" fill="#c9d5f5"/>${lines.map((l, i) => text(LEFT, y + i * MORE, 22, l)).join("")}${right && end(y, right)}`);
  }
  if (observacao) { const lines = wrap(observacao, UTIL, 20); put(lines.length * 26 + 10, () => lines.map((l, i) => text(LEFT, y + i * 26, 20, l)).join("")); }
  const bottom = foot.map((t, i) => text(LEFT, H - 30 - (foot.length - 1 - i) * 22, 18, t)).join("");
  return parts.map((body, n) => page(parts.length > 1 ? `Página ${n + 1}` : "Página", W, H, head(W, titulo, size) + body + bottom, !LIVE));
}

/** Comprovante de que a conta aceitou um texto legal, com o resumo dele. on: dia do aceite; em: a data exata, que diz quem assinava; by: quem aceitou pela empresa. */
export const acceptance = (doc, name, { on, em, by, version = LEGAL_VERSION } = {}) => paper({
  kind: "aceite", when: em ?? FIRST, fields: [["Texto", doc.title], ["Versão", version], ["Conta", name], on ? ["Aceito em", on] : ["Data do texto", version === LEGAL_VERSION ? LEGAL_DATE : "Versão anterior"], ["Aceito por", by]],
  rows: doc.summary.map((s) => [s]),
});
