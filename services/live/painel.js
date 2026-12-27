/** O que os adaptadores do painel do admin usam: listas da API no formato que a tela lê, guardadas até algo mudar. */
import { fetchAll, resource } from "@/services/live/espiar";
import { baseNow } from "@/services/live/base";

const NONE = { itens: [], total: 0 };
const hundred = (path) => `${path}${path.includes("?") ? "&" : "?"}limite=100`;
/** Resposta sem a lista não é lista vazia: dizer "nada por aqui" esconderia trabalho de quem cuida. */
const rowsOf = (r) => { if (!Array.isArray(r?.itens)) throw Object.assign(new Error("Não deu certo. Tente de novo."), { code: "resposta-invalida" }); return r.itens; };
const real = (d) => typeof d === "string" && !Number.isNaN(Date.parse(d));
/** Um dia que existe, ou vazio. */
export const dayIn = (d) => (real(d) && /^\d{4}-\d\d-\d\d/.test(d) ? d.slice(0, 10) : "");
/** Prazo que não é data vale como sem prazo. */
const tidy = (x) => ["responderAte", "ate"].reduce((o, k) => (o[k] && !real(o[k]) ? { ...o, [k]: null } : o), x);
/** Lista inteira de uma rota do painel, em até 100 por vez. path: endereço, ou função que o monta. */
export const listOf = (path) => resource(typeof path === "function" ? (...args) => hundred(path(...args)) : hundred(path), { empty: NONE, map: (r) => ({ ...r, itens: rowsOf(r).filter((x) => x?.id || x?.empresa).map(tidy) }), all: true });
/**
 * Lista que cresce para sempre (missões passadas, Pix feitos): a API filtra, busca e soma, e só vem a parte que está na tela.
 *   const PAST = longOf((q) => `/equipe/missoes?${q}`, mission);
 *   PAST.now("quando=passadas")   null enquanto não chega; depois { ...resposta, itens }
 * `itens` tem o tamanho da lista inteira. O que ainda não veio fica vazio, e é buscado quando a tela corta aquele pedaço.
 */
export function longOf(path, make) {
  const PART = resource((q, from) => `${hundred(path(q))}&cursor=${from}`, { empty: null }), made = new WeakMap(), known = new Map();
  const read = (x) => { if (!made.has(x)) made.set(x, make(x)); const v = made.get(x); known.set(v.id, v); return v; };
  const rows = (q, n) => (PART.now(q, n * 100)?.itens ?? []).filter((x) => x?.id).map(read);
  return {
    now(q) {
      const first = PART.now(q, 0);
      if (!first) return null;
      const itens = new Array(Math.max(0, Math.trunc(money(first.total))));
      itens.slice = (from = 0, to = itens.length) => { const out = []; for (let n = Math.floor(from / 100); n * 100 < Math.min(to, itens.length); n++) out.push(...rows(q, n).slice(Math.max(0, from - n * 100), to - n * 100)); return out; };
      return { ...first, itens };
    },
    /** Todas, para a planilha. */
    all: async (q) => (await fetchAll("admin", hundred(path(q)))).itens.filter((x) => x?.id).map(make),
    known: (id) => known.get(id), state: (q) => PART.state(q, 0),
  };
}
/** make(...respostas) só roda de novo quando uma resposta ou o retrato do painel muda: a tela compara pelo objeto. */
export function joined(sources, make) {
  let seen = [], value;
  return () => { const now = [baseNow("admin"), ...sources.map((s) => s.now())]; if (!seen.length || now.some((x, i) => x !== seen[i])) { value = make(...now.slice(1)); seen = now; } return value; };
}
export const money = (n) => (Number.isFinite(n) ? n : 0), words = (t) => (typeof t === "string" ? t : "");
/** A API manda o CNPJ só com números. */
export const cnpjText = (v) => words(v).replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5");
export const shop = (e) => ({ ...e, id: e?.id ?? "", nome: words(e?.nome), cnpj: cnpjText(e?.cnpj) });
/** Sem data, vale agora: a tela diz "há pouco", e não "há NaN dias". */
export const since = (at) => (Number.isNaN(Date.parse(at)) ? new Date().toISOString() : at);
/** A função por extenso. A que o aplicativo não conhece vem com o nome da API. */
export const jobText = (x) => words(x?.name) || words(x?.role);
/** Uma lista que pode passar de 100: manda em partes e junta. Uma parte que falha depois de outra ter dado certo vira falha dos itens dela, e não some com o que já foi feito. */
export async function inParts(ids, send) {
  const feitos = [], falhas = [];
  for (let i = 0; i < ids.length; i += 100) {
    const part = ids.slice(i, i + 100);
    try { const r = await send(part); feitos.push(...(r?.feitos ?? r?.feitas ?? [])); falhas.push(...(r?.falhas ?? [])); } catch (e) { if (!feitos.length) throw e; falhas.push(...part.map((id) => ({ id, motivo: e.code || "", texto: e.message }))); }
  }
  // Nenhum foi: é recusa, e não "0 marcados".
  if (!feitos.length && falhas.length) throw Object.assign(new Error(falhas[0].texto || "Não deu certo. Veja como ficou."), { code: "situacao", status: 409 });
  return { feitos, falhas };
}
/** A parte que não pode faltar: sem ela, a resposta não vale, e a tela diz que não abriu. */
export const whole = (key) => (r) => { if (!r?.[key] || typeof r[key] !== "object") throw Object.assign(new Error("Não deu certo. Tente de novo."), { code: "resposta-invalida" }); return r; };
