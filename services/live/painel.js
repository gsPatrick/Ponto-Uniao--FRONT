/** O que os adaptadores do painel do admin usam: listas da API no formato que a tela lê, guardadas até algo mudar. */
import { resource } from "@/services/live/espiar";
import { baseNow } from "@/services/live/base";

const NONE = { itens: [], total: 0 };
const hundred = (path) => `${path}${path.includes("?") ? "&" : "?"}limite=100`;
/** Lista inteira de uma rota do painel, em até 100 por vez. path: endereço, ou função que o monta. */
export const listOf = (path) => resource(typeof path === "function" ? (...args) => hundred(path(...args)) : hundred(path), { empty: NONE, map: (r) => ({ ...r, itens: Array.isArray(r?.itens) ? r.itens.filter((x) => x?.id || x?.empresa) : [] }), all: true });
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
