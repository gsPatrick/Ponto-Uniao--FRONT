/**
 * O retrato de cada área que vem da API: guarda, avisa as telas e se mantém em dia. Só existe com NEXT_PUBLIC_API=sim.
 * Como usar e exemplos: Maturacao/paginas/BASE-DA-INTEGRACAO.md.
 *
 *   o que a tela lê = o que a API mandou + o que a pessoa acabou de fazer e a API ainda não respondeu (`holds`)
 *
 * Recusou? Tira-se só aquela mudança, e o resto continua. Por isso `now` de uma ação nunca grava nada: recebe o retrato e devolve outro.
 */
import { api, LIVE } from "@/lib/api";
import { hasSession, route } from "@/lib/apps";
import { empty, kind, shape } from "@/services/live/vazio";

const KEY = "ponto.base.";
export const RULES = "ponto.regras."; // as de cada área, guardadas por services/rules.js
const SOON = 300; // várias mudanças juntas viram uma leitura
const LIVELY = 60000; // sem o canal ao vivo, pergunta a cada minuto
const AGAIN = [5000, 15000, 30000, 60000];

const here = () => (typeof window === "undefined" ? "" : window.location.pathname);
export const areaNow = (p = here()) => (/^\/(empresa|cadastro\/empresa|convite)(\/|$)/.test(p) ? "empresa" : /^\/admin(\/|$)/.test(p) ? "admin" : "autonomo");
/** Dentro de uma área, com sessão. Entrar, cadastro, baixar e o site não têm base para ler. */
const inside = (p = here()) => /^\/(autonomo|empresa|admin)(?!\/(entrar|cadastro|baixar)(\/|$))(\/|$)/.test(p);
const screens = []; // telas de fora que leem outra coisa da API: o cadastro e o convite
/** test: endereço. read(): devolve o retrato, ou {}; a falha vira "Tentar de novo", como na base. fail(e): devolve true se já cuidou. */
export const addScreen = (test, read, fail) => { screens.push({ test, read, fail }); };
/** Quem lê a base inteira de uma área. A do admin não tem uma só: junta a conta e as preferências. */
const READ = {
  autonomo: (b) => parts(b), empresa: (b) => parts(b),
  admin: async () => { const [eu, prefs] = await Promise.all([api("GET", "/equipe/eu", null, { area: "admin" }), api("GET", "/conta/preferencias", null, { area: "admin" })]); if (!eu.id) throw Object.assign(new Error("Não deu certo. Tente de novo."), { code: "resposta-invalida" }); return { conta: `admin:${eu.id}`, eu: { id: eu.id, dono: !!eu.dono }, settings: { ...prefs, email: eu.email, ...(eu.nome && { nome: eu.nome }), lidos: Array.isArray(eu.lidos) ? eu.lidos : [], foto: eu.foto ?? "", fotoBase: eu.fotoBase ?? null, fotoCorte: eu.fotoCorte ?? null } }; },
};
/** Só vem o que mudou, pelas marcas da última resposta. Parte que a API parou de mandar some daqui também. */
async function parts(b) {
  const had = b.server?.partes, tem = had && Object.entries(had).map(([k, v]) => `${k}:${v}`).join(",");
  const got = await api("GET", `/${b.area}/base${tem && tem.length < 1000 ? `?tem=${encodeURIComponent(tem)}` : ""}`, null, { area: b.area });
  const { parcial, ...rest } = got, all = parcial ? { ...b.server, ...rest } : rest;
  if (kind(all.settings) !== "object" || !Array.isArray(all.missions)) throw Object.assign(new Error("Não deu certo. Tente de novo."), { code: "resposta-invalida" });
  if (kind(all.partes) === "object") for (const k of Object.keys(all)) if (!(k in all.partes) && !["partes", "agora", "versao"].includes(k)) delete all[k];
  return all;
}

const areas = {};
const of = (area) => (areas[area] ??= { area, server: null, view: null, holds: [], status: "", running: null, next: null, fails: 0, subs: new Set(), source: null, timers: {}, read: false });
let queued = () => []; // o que espera internet, posto por link.js
export const setQueued = (fn) => { queued = fn; };
let more = {}; // o que cada área junta ao retrato e não vem na base, posto por link.js
export const setMore = (all) => { more = all; };
const gates = []; // o que mais a tela espera para abrir: as regras (services/rules.js) e as listas dela (espiar.js)
export const addGate = (fn) => { gates.push(fn); };

function fromDevice(b) {
  b.read = true;
  if (!inside()) return;
  try { const v = JSON.parse(localStorage.getItem(KEY + b.area)); if (v?.settings) b.server = v; } catch {}
}
function keep(b) { try { localStorage.setItem(KEY + b.area, JSON.stringify(b.server)); } catch { try { localStorage.removeItem(KEY + b.area); } catch {} } }
function draw(b) {
  let s = b.server ? shape(b.area, b.server) : null;
  if (s) try { const all = more[b.area]?.(s, b.server); if (all) s = shape(b.area, all); } catch (e) { console.error(e); } // sem o complemento, a base sozinha ainda serve
  for (const h of s ? [...queued(b.area, b.server.conta), ...b.holds] : []) try { s = h.now?.(s) ?? s; } catch (e) { console.error(e); } // uma mudança que não coube não derruba a tela
  b.view = s;
}
function tell(b) { draw(b); b.subs.forEach((fn) => fn()); }
/** Redesenha com o que já está aqui: troca de regra, de contato ou de uma lista lida à parte. */
export const redraw = (area) => { for (const b of area ? [of(area)] : Object.values(areas)) if (b.server) tell(b); };

/** O retrato inteiro, ou null enquanto a primeira resposta não chega: o AppShell espera por ele. */
export function baseNow(area = areaNow()) {
  const b = of(area);
  if (!b.read && typeof window !== "undefined") { fromDevice(b); draw(b); }
  const open = gates.map((ok) => ok(area)).every(Boolean); // todas, sempre: perguntar já põe cada uma para carregar, junto com a base
  if (b.view) return open ? b.view : null;
  return b.status === "carregar" ? (b.blank ??= empty(area)) : null; // a tela abre só para dizer que não abriu
}
export const settingsNow = (area) => { const b = of(area); if (!b.read && typeof window !== "undefined") { fromDevice(b); draw(b); } return b.view?.settings ?? null; };
/** O nome para quando a pessoa não escolheu um apelido. */
export const nameNow = (area) => { const s = of(area).view; return s?.worker.name || (area === "admin" && s?.settings.email) || ""; };
/** "carregar": nada chegou. "velho": mostra o de antes. Os mesmos nomes de services/trouble.js. */
export const statusNow = (area = areaNow()) => { const b = of(area); return b.view && lacks.some((f) => f(area)) ? "carregar" : b.status; };
const lacks = [];
/** fn(area): a lista principal desta tela nunca chegou e falhou. Vazio ali seria mentira. */
export const addLack = (fn) => { lacks.push(fn); };
/** Quem está usando o painel: { id, dono }, ou null antes da resposta. */
export const meNow = () => of("admin").server?.eu ?? null;
export const accountNow = (area) => of(area).server?.conta ?? "";

function say(b, status) { if (b.status !== status) { b.status = status; b.subs.forEach((fn) => fn()); } }
const left = new Set();
/** A própria pessoa está saindo de vez (excluir a conta, deixar ou encerrar a empresa): a sessão acaba de propósito, e "Entre de novo" cobriria a despedida. */
export const parting = (area, on) => { if (on) left.add(area); else left.delete(area); };
/** A sessão terminou. Quem nunca entrou neste aparelho vai direto para a entrada, sem o aviso. */
export function ended(area) {
  if (left.has(area)) return;
  if (hasSession(area)) window.dispatchEvent(new Event("sessao"));
  else window.location.replace(route("/entrar"));
}
const later = (b, name, ms, fn) => { clearTimeout(b.timers[name]); b.timers[name] = setTimeout(fn, ms); };
const fresh = [];
/** fn(area, retrato): chegou leitura nova, e a tela ainda não desenhou. */
export const onFresh = (fn) => { fresh.push(fn); };
async function pull(b) {
  const own = screens.find((x) => x.test.test(here()));
  if (b.area !== areaNow() || (!own && !inside())) return true;
  try {
    if (own) { b.server = await own.read() ?? {}; b.fails = 0; b.status = ""; tell(b); return true; }
    const got = await READ[b.area](b), same = !!got.versao && got.versao === b.server?.versao && !b.status;
    b.server = got; b.fails = 0; b.status = "";
    fresh.forEach((fn) => fn(b.area, got));
    if (!same) { keep(b); tell(b); }
    return true;
  } catch (e) {
    if (!e.code && !e.status) console.error(e);
    if (own?.fail?.(e)) return false;
    if (e.status === 401 && !own) { ended(b.area); return false; }
    if (e.code === "cadastro-pendente") { window.location.replace(route(b.area === "empresa" ? "/cadastro/empresa" : "/cadastro")); return false; }
    // Sem internet, a faixa própria já avisa: dizer "dados de antes" seria repetir.
    say(b, !b.server ? "carregar" : navigator.onLine ? "velho" : "");
    if (b.subs.size && navigator.onLine) later(b, "again", e.wait || AGAIN[Math.min(b.fails++, AGAIN.length - 1)], () => refresh(b.area));
    return false;
  }
}
/** Lê de novo. A leitura que já estava andando pode ter saído antes da mudança: quem pede agora espera a seguinte. Devolve se deu certo; nunca lança. */
export function refresh(area = areaNow()) {
  const b = of(area);
  const start = () => { b.running = pull(b).finally(() => { b.running = null; }); return b.running; };
  if (!b.running) return start();
  return (b.next ??= b.running.then(() => { b.next = null; return start(); }));
}
export const refreshSoon = (area) => later(of(area), "soon", SOON, () => refresh(area));

/** Põe uma mudança na tela já. Devolve { drop }: a API recusou, tire; e { settle }: aceitou, tire quando a leitura nova chegar. */
export function hold(area, now) {
  const b = of(area), h = { now };
  if (now) { b.holds.push(h); tell(b); }
  const drop = () => { const i = b.holds.indexOf(h); if (i >= 0) { b.holds.splice(i, 1); tell(b); } };
  return { drop, async settle(read = true) {
    // Sem leitura nova, a mudança fica guardada como se tivesse vindo da API: ela já aceitou.
    if (read && await refresh(area)) return drop();
    if (now && b.server) { try { b.server = { ...b.server, ...only(b.server, now(shape(area, b.server))) }; } catch {} b.server = { ...b.server, partes: undefined, versao: undefined }; keep(b); }
    drop();
  } };
}
const only = (server, view) => Object.fromEntries(Object.entries(view).filter(([k]) => k in server));

/* Em dia sem ninguém pedir: canal ao vivo, volta da internet, volta para a aba e, sem o canal, de minuto em minuto. */
function listen(b) {
  if (!inside() || b.source || b.area === "admin" && b.quietLive || !b.subs.size || document.hidden || !navigator.onLine || typeof EventSource === "undefined") return;
  const s = new EventSource(`/api/v1/eventos?area=${b.area === "admin" ? "equipe" : b.area}`);
  b.source = s;
  const on = () => { changed(b.area); refreshSoon(b.area); };
  s.addEventListener("mudou", on); s.addEventListener("tudo", on);
  s.addEventListener("vagas", (e) => { try { seats(b, JSON.parse(e.data).missoes); } catch {} });
  s.addEventListener("sair", () => { quiet(b); refresh(b.area); });
  s.onerror = () => { if (s.readyState === EventSource.CLOSED) { quiet(b); b.quietLive = true; } }; // recusado: fica a pergunta de minuto em minuto
}
const empty1 = (_, i) => ({ id: `x${i}`, name: "", status: "reservada", hoursOk: false, rating: 0 }); // como a API manda quem não é a pessoa
/** { id: [ocupados, lugares] ou null }: alguém reservou, saiu, ou a loja mudou. Só troca o número na lista, sem ler nada. A missão da própria pessoa vem pela leitura. */
function seats(b, moved) {
  let any = false;
  const missions = b.server?.missions?.flatMap((m) => {
    const now = moved[m.id];
    if (now === undefined || m.people.some((p) => p.id === "voce")) return [m];
    any = true;
    return now ? [{ ...m, seats: now[1], people: Array.from({ length: now[0] }, empty1) }] : [];
  });
  if (!any) return;
  // Esta parte já não é a que a API marcou: a próxima leitura pede ela inteira.
  const { missions: _, ...partes } = b.server.partes ?? {};
  b.server = { ...b.server, missions, versao: "", partes }; tell(b);
}
let changed = () => {};
/** "Tentar de novo": a base e as listas desta tela. */
export const readAgain = (area = areaNow()) => { changed(area); return refresh(area); };
/** fn(area): algo mudou no servidor, e o que foi lido à parte ficou velho. */
export const setChanged = (fn) => { changed = fn; };
function quiet(b) { b.source?.close(); b.source = null; }
// Só a área desta tela (pulse): a outra é apenas ouvida, e abrir o canal dela, sem sessão, daria 401 a cada volta.
const wake = () => { for (const b of Object.values(areas)) if (b.timers.pulse) { if (document.hidden) quiet(b); else { b.quietLive = false; listen(b); changed(b.area); refresh(b.area); } } };
const others = (e) => { for (const b of Object.values(areas)) if (e.key === KEY + b.area && e.newValue) { fromDevice(b); tell(b); } }; // outra aba leu
let ears = false;
function ear() {
  if (ears) return; ears = true;
  document.addEventListener("visibilitychange", wake); window.addEventListener("online", wake); window.addEventListener("storage", others);
  window.addEventListener("procurar", wake); // puxar a tela para atualizar
}
/** fn roda a cada mudança da área. A primeira tela que ouve pede a base. */
export function onBase(fn, area = areaNow()) {
  if (!LIVE) return () => {};
  const b = of(area);
  // Peça que lê as duas áreas de uma vez (Push): a outra só é ouvida, nunca pedida. A sessão pode não existir, e o 401 dela tiraria a pessoa daqui.
  if (area !== areaNow()) { b.subs.add(fn); return () => b.subs.delete(fn); }
  b.subs.add(fn);
  if (!b.timers.pulse) { // pelo relógio, e não pela conta de quem ouve: a mesma função pode ouvir duas vezes
    ear(); (b.running || refresh(area)).then(() => listen(b)); // o React monta duas vezes em desenvolvimento: uma leitura basta
    b.timers.pulse = setInterval(() => { if (b.source?.readyState !== 1 && !document.hidden && navigator.onLine) { changed(area); refresh(area); } }, LIVELY);
  }
  return () => { b.subs.delete(fn); if (!b.subs.size) { quiet(b); clearInterval(b.timers.pulse); b.timers.pulse = null; clearTimeout(b.timers.again); clearTimeout(b.timers.soon); } };
}
/** Só para os testes. */
export const forgetAll = () => { left.clear(); for (const b of Object.values(areas)) { quiet(b); Object.values(b.timers).forEach((t) => { clearTimeout(t); clearInterval(t); }); } for (const k of Object.keys(areas)) delete areas[k]; };
