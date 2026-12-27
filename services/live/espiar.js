/**
 * O que não vem na base e a tela lê na hora: detalhe, histórico, listas do painel.
 *
 *   const FATURA = resource((id) => `/empresa/faturas/${id}`, { empty: null });
 *   FATURA.now(id)    o que já chegou, ou `empty`; se não chegou, busca, e a tela redesenha sozinha
 *   FATURA.state(id)  { value, loading, error, lost }   lost: nunca chegou, e tentar de novo pode resolver
 *
 * Lista que a tela mostra ao abrir entra em `screens`, no arquivo de acoes/ da frente: a tela espera por ela, em vez de dizer "nada aqui" antes da hora.
 */
import { api } from "@/lib/api";
import { addGate, addLack, areaNow, ended, redraw, setChanged } from "@/services/live/base";

let screens = {}; // posto por ligar.js: importar acoes/ daqui daria a volta, porque elas importam este arquivo
export const setScreens = (all) => { screens = all; };

const REST = 10000, PAGES = 1000, AT_ONCE = 5; // depois de falhar, espera; PAGES: trava contra uma lista que se repete
const kept = new Map(); // "área path" → { value, has, stale, error, until, running }

const after = (path, cursor) => `${path}${path.includes("?") ? "&" : "?"}cursor=${encodeURIComponent(cursor)}`;
/** A lista inteira. Quando a API diz o total e a posição, as outras partes vêm juntas, poucas de cada vez; senão, uma depois da outra. */
export async function fetchAll(area, path) {
  const first = await api("GET", path, null, { area });
  let { proximo } = first, itens = first.itens;
  const step = Number(proximo);
  if (Array.isArray(itens) && step > 0 && step === itens.length && Number.isInteger(first.total) && first.total > step) {
    const from = Array.from({ length: Math.min(PAGES, Math.ceil(first.total / step)) - 1 }, (_, i) => (i + 1) * step), parts = [];
    let last = null;
    const work = async () => { while (from.length) { const at = from.shift(), r = await api("GET", after(path, at), null, { area }); parts[at / step] = r.itens ?? []; if (at + step >= first.total) last = r.proximo; } };
    await Promise.all(Array.from({ length: AT_ONCE }, work));
    itens = [itens, ...parts.slice(1)].flat(); proximo = last; // a lista cresceu enquanto vinha: segue daí
  }
  for (let n = 1; proximo && n < PAGES; n++) { const r = await api("GET", after(path, proximo), null, { area }); itens = [...itens, ...(r.itens ?? [])]; proximo = r.proximo; }
  return { ...first, itens, proximo: null };
}
/**
 * path: endereço ou função que o monta. map(resposta) devolve o que a tela lê; empty: enquanto não chega, e também se vier vazio.
 * all: segue as páginas até o fim. area: vazia, é a da tela.
 */
export function resource(path, { empty = null, map = (r) => r, all = false, area = "" } = {}) {
  const where = (args) => (typeof path === "function" ? path(...args) : path);
  function entry(args) {
    const at = area || areaNow(), to = where(args), key = `${at} ${to}`;
    if (!kept.has(key)) kept.set(key, { value: empty, has: false, stale: true, error: null, until: 0, running: null });
    const e = kept.get(key);
    const load = () => (e.running ??= (async () => {
      e.stale = false;
      try { e.value = map(await (all ? fetchAll(at, to) : api("GET", to, null, { area: at }))) ?? empty; e.has = true; e.error = null; } catch (err) {
        if (!err.code && !err.status) console.error(err);
        e.error = err; e.stale = true; e.until = Date.now() + (err.wait || REST);
        if (err.status === 401) ended(at);
        else setTimeout(() => redraw(at), e.until - Date.now()); // tenta de novo se a tela ainda quiser
      }
      e.running = null;
      redraw(at);
    })());
    // Fora da hora de desenhar: buscar no meio do desenho avisaria outras telas cedo demais.
    if (e.stale && !e.running && Date.now() >= e.until && typeof window !== "undefined") queueMicrotask(() => { if (e.stale && Date.now() >= e.until) load(); });
    return { e, load };
  }
  return { now: (...args) => entry(args).e.value, state: (...args) => { const { e } = entry(args); return { value: e.value, loading: !e.has && !e.error, error: e.error, lost: !e.has && !!e.error && !(e.error.status >= 400 && e.error.status < 500 && ![408, 429].includes(e.error.status)) }; }, load: (...args) => { const x = entry(args); x.e.until = 0; return x.load(); } };
}
/** Tudo o que foi lido à parte ficou velho: continua na tela e é lido de novo se ainda estiver em uso. */
export const outdated = (area) => { for (const [key, e] of kept) if (key.startsWith(`${area} `)) { e.stale = true; e.until = 0; } };
setChanged((area) => { outdated(area); redraw(area); });
const mainLists = () => { const path = window.location.pathname; return (Object.entries(screens).find(([p]) => path === p)?.[1] ?? []).map((r) => (typeof r === "function" ? r() : r).state()); };
addGate(() => mainLists().every((s) => !s.loading));
addLack((area) => area === areaNow() && mainLists().some((s) => s.lost)); // a tela diz que não abriu, com Tentar de novo
export const forgetPeeks = () => kept.clear();
