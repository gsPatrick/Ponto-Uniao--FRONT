/**
 * O que mudou no painel, em um lugar só. Demonstração: os itens nascem do volume escolhido em Simular, e neste aparelho fica só a diferença.
 * Início, menu, agenda, sino e páginas leem daqui: uma ação muda todos, e toda ação vira uma linha do Registro.
 * Com a API ligada, este arquivo só avisa que algo mudou: os dados vêm de services/live/, e nada daqui é exemplo nem fica no aparelho.
 */
import { LIVE } from "@/lib/api";
import { today } from "@/lib/missions";
import { volumeOf } from "@/services/admin/demo";
import { baseNow } from "@/services/live/base";
import { sampleOn } from "@/services/sample";
import { adminStore } from "@/services/settings";

const KEY = "ponto.admin", KEEP = 200; // linhas do registro guardadas no aparelho
export const ME = { id: "a1", email: "admin@exemplo.com" };
const subs = new Set(), read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
let state; // { volume, dia, em: quando a demonstração começou, mudou: { assunto: { id: campos } }, acoes: [] }
const write = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {} };
const fresh = () => ({ volume: volumeOf(adminStore.get().volume), dia: today(), em: Date.now(), mudou: {}, acoes: [] });
/** Ligado à API: vazio, sem exemplo, e um objeto novo a cada vez que a base ou uma lista lida à parte muda. */
let view, blank;
function liveNow() { const now = baseNow("admin"); if (!blank || view !== now) { view = now; blank = { volume: "novo", dia: today(), em: Date.now(), mudou: {}, acoes: [] }; } return blank; }
let shown; // a conta de exemplo do guia
/** O retrato de agora. Trocar de volume ou de dia recomeça a demonstração. "Há quanto tempo espera" conta de `em`: assim o aviso lido continua o mesmo. */
export function adminNow() {
  if (sampleOn()) return shown?.dia === today() ? shown : (shown = { volume: "comum", dia: today(), em: Date.now(), mudou: {}, acoes: [] });
  if (LIVE) return liveNow();
  if (!state) state = read();
  if (state.volume !== volumeOf(adminStore.get().volume) || state.dia !== today()) { state = fresh(); write(); }
  return state;
}
function save(next) { if (sampleOn()) return; state = next; write(); subs.forEach((f) => f()); }
export const resetAdmin = () => { if (!LIVE) save(fresh()); };
if (!LIVE && typeof window !== "undefined") window.addEventListener("storage", (e) => { if (e.key === KEY) { state = read(); subs.forEach((f) => f()); } });
/** Com a API, adminStore.subscribe já ouve a base (onBase): ouvir outra vez com a mesma função deixaria um relógio solto. */
export const subscribeAdmin = (fn) => { subs.add(fn); const off = adminStore.subscribe(fn); return () => { subs.delete(fn); off(); }; };

/** Guarda o resultado até algo mudar. O mesmo objeto enquanto nada muda: serve direto em useAdmin. */
export function live(make) { let seen, value; return () => { const s = adminNow(); if (seen !== s) { value = make(s); seen = s; } return value; }; }
/** Como live, e também a cada minuto: para o que anda com o relógio, como missão que começou e turma que terminou. */
export function liveByMinute(make) { let seen, minute, value; return () => { const s = adminNow(), m = Math.floor(Date.now() / 60000); if (seen !== s || minute !== m) { value = make(s); seen = s; minute = m; } return value; }; }
/** Os itens com o que mudou por cima. Mudança com `novo: true` entra como item a mais, no começo. */
export function apply(assunto, items) {
  const all = adminNow().mudou[assunto] || {}, ids = new Set(items.map((x) => x.id));
  return [...Object.entries(all).filter(([id, p]) => p.novo && !ids.has(id)).map(([id, p]) => ({ id, ...p })), ...items.map((x) => (all[x.id] ? { ...x, ...all[x.id] } : x))];
}
/** Das listas de um assunto, só o que ainda espera a equipe. Item decidido recebe `feito`. */
export const waitingOf = (lists) => Object.fromEntries(Object.entries(lists).map(([id, l]) => [id, l.filter((x) => !x.feito)]));

export const fail = (code, message, status = 422) => { throw Object.assign(new Error(message), { code, status }); };
/**
 * Grava a mudança e o registro de uma vez, no formato de GET /auditoria. `acao` é o nome da API ("recarga.confirmar").
 * list: [{ id, nome, alvo, patch, centavos, detalhe }]. Sem patch, só registra. outros: { outroAssunto: { id: campos } }, para o que muda junto.
 */
export function record(assunto, acao, list, outros = {}) {
  if (LIVE) fail("nao-ligado", "Esta parte ainda não está pronta.", 501); // ação sem link(): recusa, nunca finge que deu certo
  const s = adminNow(), em = new Date().toISOString(), mudou = { ...s.mudou };
  const put = (area, id, patch) => { mudou[area] = { ...mudou[area], [id]: { ...mudou[area]?.[id], ...patch } }; };
  for (const x of list) if (x.patch) put(assunto, x.id, x.patch);
  for (const [area, all] of Object.entries(outros)) for (const [id, patch] of Object.entries(all)) put(area, id, patch);
  const rows = list.map((x, i) => ({ id: `${acao}-${x.id}-${em}-${i}`, acao, quem: ME, alvo: x.alvo ?? null, nome: x.nome, detalhe: { ...(x.centavos !== undefined && { centavos: x.centavos }), ...x.detalhe }, em }));
  save({ ...s, mudou, acoes: [...rows, ...s.acoes].slice(0, KEEP) });
}
/** Só o registro, depois de uma ação que já deu certo. Com a API, quem anota é ela, no mesmo passo em que grava. */
export const jot = (...args) => { if (!LIVE) record(...args); };
