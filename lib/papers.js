/**
 * Papéis que o sistema gera: comprovantes, faturas e aceites. Cada um vira páginas para ver e baixar.
 * Quem assina, título, observação e rodapé vêm do painel, com o que valia quando o papel nasceu. O que está vazio some.
 */
import { LIVE } from "@/lib/api";
import { LEGAL_DATE, LEGAL_VERSION } from "@/lib/legal/meta";
import { cnpjEscrito, contatoEscrito } from "@/lib/regras-texto/escrever";
import { page, text, widthOf, wrap } from "@/lib/samples";
import { configAt } from "@/services/config";

const [W, H, LEFT, UTIL, FIELD] = [800, 1131, 64, 672, 58];
const [BLUE, ORANGE, SOFT, PALE, EDGE, WHITE] = ["#12235a", "#ff6b1a", "#52608c", "#f1f4fb", "#c9d5f5", "#ffffff"];
const TONE = { certo: [WHITE, BLUE], espera: ["#33437c", WHITE], alerta: [ORANGE, BLUE] };
const VALUE = 170, DATE = 72;
const FIRST = "2000-01-01";
/** "2026-12-05" → "05/12/2026" */
export const fullDate = (day) => (day ? day.split("-").reverse().join("/") : "");
const right = (x, y, size, t, weight = 700, fill = BLUE) => text(x, y, size, t, weight, fill).replace("<text", '<text text-anchor="end"');
/** Letra de título. A classe ganha a fonte da marca em DocumentViewer/save.js. */
const big = (t) => `<g class="titulo">${t}</g>`;
const logo = (x, y, size, color) => `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 64 64"><path d="M14 24v10a18 18 0 0 0 36 0V24" fill="none" stroke="${color}" stroke-width="12" stroke-linecap="round"/><circle cx="32" cy="18" r="9" fill="${ORANGE}"/></svg>`;
const rule = (y, x = LEFT, w = UTIL) => `<rect x="${x}" y="${y}" width="${w}" height="1" fill="${EDGE}"/>`;
const box = (y, h) => `<rect x="${LEFT}" y="${y}" width="${UTIL}" height="${h}" rx="19" fill="${PALE}"/>`;
const small = (t, size, width) => Math.min(size, Math.floor((size * width) / Math.max(1, widthOf(t, size))));
const fill = (t, data) => t.replace(/\{([a-z]+)\}/g, (all, k) => data[k] ?? all);

/** { titulo, observacao, rodape, contato, emissor }, como a API manda em `papel`. when: o dia em que o papel nasceu; sem ele, agora. */
export function signature(kind, when, data = {}) {
  const { empresa, contatos, papeis } = configAt(when), contato = contatoEscrito(contatos);
  return {
    titulo: fill(papeis[kind].titulo, data), observacao: papeis[kind].observacao, rodape: empresa.papel, contato: contato && `Fale com a gente ${contato}.`,
    emissor: { razao: empresa.razao, cnpj: cnpjEscrito(empresa.cnpj), endereco: empresa.endereco },
  };
}
/**
 * O mesmo desenho do PDF que a API entrega (API/src/templates/pdf/_base.js). Aqui ele aparece na tela; mudou um, mude o outro.
 * kind: qual papel. data: o que entra no título, como { mes }. signed: o bloco `papel` da API, que vale mais.
 * hero: [nome, valor], o número do alto. status: { text, tone }. fields: [nome, valor]; vazio some.
 * rows: [texto, valor, { date, sub }] ou { title, value, text }, que abre uma parte. sums: [nome, valor]. total: [nome, valor]. notice: frase fixa.
 */
export function paper({ kind, when, data, signed, hero, status, fields, rows, sums = [], total, notice }) {
  const { titulo, observacao, rodape, contato, emissor: e = {} } = signed ?? signature(kind, when, data);
  const issuer = [e.razao, e.cnpj && `CNPJ ${e.cnpj}`, e.endereco].filter(Boolean).flatMap((t) => wrap(t, 330, 12).map((l) => [l, t === e.razao]));
  const foot = [rodape, contato].filter(Boolean).flatMap((t) => wrap(t, UTIL - 120, 12)), footAt = H - 38 - Math.max(0, foot.length - 1) * 16, limit = footAt - 36;
  const title = wrap(titulo, UTIL, 34), from = Math.max(166, 62 + issuer.length * 16 + 50), after = from + (title.length - 1) * 38;
  const cover = after + (hero ? 100 : status ? 56 : 0) + 34;
  const pill = status && (() => { const w = Math.min(260, widthOf(status.text, 14) + 38), x = hero ? LEFT + UTIL - w : LEFT, y = hero ? after + 50 : after + 20, [bg, ink] = TONE[status.tone] ?? TONE.certo; return `<rect x="${x}" y="${y}" width="${w}" height="32" rx="16" fill="${bg}"/>${text(x + w / 2, y + 21, 14, status.text, 700, ink).replace("<text", '<text text-anchor="middle"')}`; })();
  const parts = [`<rect width="${W}" height="${cover}" fill="${BLUE}"/>${logo(LEFT - 9, 42, 54, WHITE)}${big(text(LEFT + 48, 76, 21, "ponto união", 700, WHITE))}`
    + issuer.map(([t, name], i) => right(LEFT + UTIL, 62 + i * 16, 12, t, name ? 700 : 400, name ? WHITE : EDGE)).join("")
    + big(title.map((t, i) => text(LEFT, from + i * 38, 34, t, 700, WHITE)).join(""))
    + (hero ? text(LEFT, after + 36, 13, hero[0], 400, EDGE) + big(text(LEFT, after + 82, small(hero[1], 42, UTIL - 270), hero[1], 700, WHITE)) : "") + (pill || "")];
  let y = cover + 32;
  const add = (t) => { parts[parts.length - 1] += t; };
  /** Abre página se o pedaço não couber. Devolve se abriu. */
  const need = (h) => { if (y + h <= limit) return false; parts.push(logo(LEFT - 7, 34, 38, BLUE) + text(LEFT + 38, 60, small(titulo, 14, UTIL - 60), titulo, 700, SOFT) + rule(84)); y = 104; return true; };

  // O comprido ocupa a linha inteira; os outros vão de dois em dois.
  const lines = [], half = 300;
  for (const f of fields.filter(([, v]) => v)) { const whole = widthOf(f[1], 15) > half, last = lines.at(-1); if (!whole && last?.length === 1 && !last.whole) last.push(f); else lines.push(Object.assign([f], { whole })); }
  if (lines.length) {
    const drawn = lines.map((l) => l.map(([k, v]) => [k, wrap(v, l.whole ? UTIL - 48 : half, 15)])), tall = drawn.map((l) => FIELD + (Math.max(...l.map(([, v]) => v.length)) - 1) * 19), h = tall.reduce((a, b) => a + b, 0) + 24;
    need(h); add(box(y, h));
    let at = y + 34;
    drawn.forEach((l, i) => { add(l.map(([k, v], n) => text(LEFT + 24 + n * 324, at, 12, k, 400, SOFT) + v.map((t, m) => text(LEFT + 24 + n * 324, at + 20 + m * 19, 15, t, 700, BLUE)).join("")).join("")); at += tall[i]; });
    y += h + 30;
  }
  let inside = false;
  for (const r of rows) {
    if (!Array.isArray(r)) {
      if (inside) y += 24;
      const name = wrap(r.title, UTIL - (r.value ? VALUE + 10 : 0), 19);
      need(name.length * 24 + 74);
      add(big(name.map((t, i) => text(LEFT, y + 18 + i * 24, 19, t, 700, BLUE)).join("")) + (r.value ? right(LEFT + UTIL, y + 18, small(r.value, 15, VALUE), r.value) : ""));
      y += name.length * 24 + 8;
      for (const t of r.text ? wrap(r.text, UTIL, 13) : []) { need(18); add(text(LEFT, y + 10, 13, t, 400, SOFT)); y += 20; }
      inside = true; continue;
    }
    const [left, value = "", { date = "", sub = "" } = {}] = r, x = LEFT + (date ? DATE : 0), width = UTIL - (date ? DATE : 0) - (value ? VALUE + 14 : 0);
    const main = wrap(left, width, 14), more = sub ? wrap(sub, width, 12) : [], h = main.length * 19 + more.length * 16 + 22;
    if (!need(h)) add(rule(y));
    add((date ? text(LEFT, y + 25, 13, date, 400, SOFT) : "") + main.map((t, i) => text(x, y + 25 + i * 19, 14, t, 700, BLUE)).join("") + more.map((t, i) => text(x, y + 24 + main.length * 19 + i * 16, 12, t, 400, SOFT)).join("") + (value ? right(LEFT + UTIL, y + 25, small(value, 14, VALUE), value) : ""));
    y += h; inside = true;
  }
  if (rows.length) y += 24;
  const add2 = sums.filter(([, v]) => v);
  if (add2.length || total) {
    const names = add2.map(([n]) => wrap(n, 380, 14)), h = names.reduce((t, n) => t + n.length * 18 + 11, 0) + (add2.length ? 24 : 0) + (total ? 58 : 0);
    need(h); add(box(y, h));
    let at = y + (add2.length ? 34 : 0);
    add2.forEach(([, v], i) => { add(names[i].map((t, n) => text(LEFT + 24, at + n * 18, 14, t, 400, SOFT)).join("") + right(LEFT + UTIL - 24, at, small(v, 14, 220), v)); at += names[i].length * 18 + 11; });
    if (total) add((add2.length ? rule(at - 12, LEFT + 24, UTIL - 48) : "") + big(text(LEFT + 24, at + (add2.length ? 24 : 36), 17, total[0], 700, BLUE) + right(LEFT + UTIL - 24, at + (add2.length ? 25 : 37), small(total[1], 23, 230), total[1])));
    y += h + 28;
  }
  for (const [t, color] of [[observacao, BLUE], [notice, SOFT]]) for (const line of t ? wrap(t, UTIL, 13) : []) { need(18); add(text(LEFT, y + 12, 13, line, 400, color)); y += 19; }
  return parts.map((body, n) => ({ ...page(parts.length > 1 ? `Página ${n + 1}` : "Página", W, H, body + rule(footAt - 22) + (foot.length ? foot : ["Ponto União"]).map((t, i) => text(LEFT, footAt + i * 16, 12, t, 400, SOFT)).join("") + right(LEFT + UTIL, footAt, 12, `Página ${n + 1} de ${parts.length}`, 400, SOFT), !LIVE), paper: true }));
}

/** Comprovante de que a conta aceitou um texto legal, com o resumo dele. on: dia do aceite; em: a data exata, que diz quem assinava; by: quem aceitou pela empresa. */
export const acceptance = (doc, name, { on, em, by, version = LEGAL_VERSION } = {}) => paper({
  kind: "aceite", when: em ?? FIRST, status: { text: on ? `Aceito em ${on}` : "Aceito no cadastro", tone: "certo" },
  fields: [["Texto", doc.title], ["Versão", version], ["Conta", name], on ? ["Aceito em", on] : ["Data do texto", version === LEGAL_VERSION ? LEGAL_DATE : "Versão anterior"], ["Aceito por", by]],
  rows: [{ title: "Em resumo" }, ...doc.summary.map((s) => [s])],
});
/** Onde a API entrega o mesmo comprovante em PDF, com o texto inteiro. Sem o aceite guardado, não há arquivo. */
export const acceptancePdf = (item, accepted) => (accepted?.id ? `/termos/aceites/${accepted.id}.pdf?texto=${item.replace("aceite-", "")}` : "");
