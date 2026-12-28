"use client";
/**
 * As regras do negócio em versões, com histórico. Uma versão nunca muda nem some; voltar atrás é publicar outra.
 * Na demonstração, tudo fica neste aparelho e passa de uma aba para a outra. Com a API, o site lê as públicas de /config,
 * e cada área lê as dela, com services/live/regras.js. Versão antiga é buscada quando a tela pede.
 *
 *   ação nova        const { version, values } = rulesNow();  guarde ruleVersion: version no registro
 *   já existe        rulesOf(x.ruleVersion, m.role).CANCEL_UNTIL      sem versão, vale a 1
 *   na tela          const { version, values, updatedAt } = useRules();
 *
 * Quem importa de lib/rules.js também vê o valor novo, desde que leia dentro da função.
 */
import { useSyncExternalStore } from "react";
import { applyRules, FIRST_RULES } from "@/lib/rules";
import { applyRoles, FIRST_ROLES } from "@/lib/missions";
import { diffRules, forRole, RULE, ruleWarnings, WITH_PASSWORD } from "@/lib/ruleList";
import { rulesError } from "@/lib/rulesError";
import { LIVE } from "@/lib/api";
import { addGate, onFresh, redraw, RULES } from "@/services/live/base";
import { readRules, readVersion, sendRules } from "@/services/live/regras";

const KEY = "ponto.regras";
const WRONG = "errada123"; // a senha que mostra a recusa, a mesma da entrada do painel
const FIRST = { version: 1, values: Object.freeze({ ...FIRST_RULES, ROLES: FIRST_ROLES }), mudou: [], em: "", por: "", motivo: "Valores iniciais" };
const START = [FIRST];
const fail = (code, status, message, extra) => Object.assign(new Error(message), { code, status, ...extra });

let state = null; // da mais velha à mais nova
let on = false;
const subs = new Set();
/** Regra criada depois de uma versão entra nela com o valor inicial. */
const read = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(saved) && saved.length ? [FIRST, ...saved.map((v) => ({ ...v, values: { ...FIRST.values, ...v.values } }))] : START;
  } catch { return START; }
};
const all = () => state ?? (typeof window === "undefined" ? START : read());
const last = () => all().at(-1);
function set(next) {
  state = next;
  applyRules(last().values);
  applyRoles(last().values.ROLES);
  subs.forEach((fn) => fn());
}
/** Liga uma vez, depois da primeira pintura: antes disso, servidor e navegador mostram os valores iniciais. Só o AppFrame chama. */
export function startRules() {
  if (on) return;
  on = true;
  if (LIVE) return subs.forEach((fn) => fn()); // o que chegou antes da primeira pintura
  window.addEventListener("storage", (e) => { if (e.key === KEY || e.key === null) set(read()); });
  const found = read();
  if (found.length > 1) set(found); else state = found;
}
/** fn roda a cada troca, daqui ou de outra aba. Devolve como parar. */
export const onRules = (fn) => { subs.add(fn); return () => subs.delete(fn); };

export const rulesNow = () => last();
/** roleId: a função da missão. Ela pode ter regras próprias, que vencem as gerais. */
export const rulesOf = (version = 1, roleId) => forRole((all().find((v) => v.version === version) ?? (LIVE ? ask(version) : FIRST)).values, roleId);
/** As de agora para uma função: para a missão ou a reserva que vai nascer. */
export const rulesFor = (roleId) => forRole(last().values, roleId);

/* Com a API. */
let area = "", asked = {}, story = [];
const complete = (values) => ({ ...FIRST.values, ...values });
const isList = (v) => Array.isArray(v?.ROLES) && v.ROLES.length > 0;
/** As públicas, de /config. O layout chama com o que montou o HTML, e services/config.js a cada leitura. Área logada tem as dela, mais completas. */
export function publicRules(config, quiet) {
  const values = { ...config?.regras, ROLES: config?.funcoes };
  if (area || !isList(values)) return;
  const next = [{ ...FIRST, values: complete(values) }];
  if (state && !diffRules(state.at(-1).values, next[0].values).length) return;
  if (!quiet) return set(next);
  state = next; applyRules(next[0].values); applyRoles(next[0].values.ROLES);
}
function put(at, r) {
  area = at; asked = {}; story = r.history ?? [];
  const now = { version: r.version, values: complete(r.values), mudou: [], em: r.em, por: r.por, motivo: r.motivo };
  set([...(state ?? []).filter((v) => v.kept && v.version !== now.version), now]);
}
const waiting = {}; // área: a leitura que está andando
async function load(at) {
  try {
    const r = await readRules(at);
    if (!isList(r.values)) throw Object.assign(new Error("Não deu certo. Tente de novo."), { code: "resposta-invalida" });
    try { localStorage.setItem(RULES + at, JSON.stringify(r)); } catch {}
    put(at, r);
  } catch (e) { if (!e.code && !e.status) console.error(e); }
  waiting[at] = null; tried = at;
  redraw(at);
}
let tried = "", when = 0;
const TEAM = 60000; // o painel não recebe a versão junto: confere no máximo a cada minuto
const start = (at) => { when = Date.now(); waiting[at] ??= load(at); };
if (LIVE) {
  onFresh((at, { regrasVersao }) => { if (at === "admin" ? Date.now() - when > TEAM : area !== at || regrasVersao !== last().version) start(at); });
  // A tela não abre com a regra de exemplo: espera a de verdade, a guardada neste aparelho ou a certeza de que não veio.
  addGate((at) => {
    if (area === at || tried === at) return true;
    try { const r = JSON.parse(localStorage.getItem(RULES + at)); if (isList(r?.values)) { queueMicrotask(() => { if (area !== at) { put(at, r); redraw(at); } }); return false; } } catch {}
    if (!waiting[at]) queueMicrotask(() => start(at));
    return false;
  });
}
/** Versão que ainda não veio: a tela mostra a de agora e troca quando chegar. */
function ask(version) {
  if (area && !asked[version] && version < last().version) {
    const at = area;
    asked[version] = readVersion(at, version).then((values) => { if (area === at) { set([{ version, values: complete(values), mudou: [], em: "", por: "", motivo: "", kept: true }, ...state].sort((a, b) => a.version - b.version)); redraw(at); } })
      .catch((e) => { if (!e.code && !e.status) console.error(e); setTimeout(() => { delete asked[version]; }, 30000); });
  }
  return last();
}
/** { version, values, updatedAt, reason, by }. Na primeira pintura, os valores iniciais. */
const views = new WeakMap();
const view = (v) => { if (!views.has(v)) views.set(v, { version: v.version, values: v.values, updatedAt: v.em, reason: v.motivo, by: v.por }); return views.get(v); };
const first = () => view(LIVE && state ? state[0] : FIRST);
export const useRules = () => useSyncExternalStore(onRules, () => view((state ?? START).at(-1)), first);

const maskKey = (v) => (!v ? "" : v.includes("@") ? v.replace(/^(.{2}).*(@.*)$/, "$1•••$2") : `•••${v.slice(-4)}`);
const hide = (m) => (m.regra === "PAY_TO" && m.item === "chave" ? { ...m, antes: maskKey(m.antes), depois: maskKey(m.depois) } : m);
/**
 * [{ versao, em, por, motivo, mudou: [{ regra, item?, antes, depois }] }], da mais nova à mais antiga, com a chave Pix escondida.
 * rule: só as trocas daquela regra. Tela de quem não é da equipe não mostra `por`, `motivo` nem as regras do outro público.
 */
const told = () => (LIVE ? story : all().slice(1).reverse().map((v) => ({ versao: v.version, em: v.em, por: v.por, motivo: v.motivo, mudou: v.mudou })));
export const rulesHistory = ({ rule, from, to } = {}) => told()
  .filter((v) => (!from || day(v.em) >= from) && (!to || day(v.em) <= to))
  .map((v) => ({ ...v, mudou: v.mudou.filter((m) => !rule || m.regra === rule).map(hide) }))
  .filter((v) => v.mudou.length);
const day = (at) => new Date(at).toLocaleDateString("sv-SE");

const join = (now, values) => ({ ...now, ...values, ...(values.PAY_TO && { PAY_TO: { ...now.PAY_TO, ...values.PAY_TO } }) });
/** O que mudaria, sem salvar: { version, mudou, erro, warnings, needsPassword, meanwhile }. meanwhile: o que outra pessoa trocou desde `base`. */
export function previewRules({ base, values }) {
  const now = last(), next = join(now.values, values), mudou = diffRules(now.values, next);
  return { version: now.version, mudou: mudou.map((m) => ({ ...hide(m), name: RULE[m.regra]?.name, when: RULE[m.regra]?.when })), erro: rulesError(next, now.values), warnings: ruleWarnings(now.values, next), needsPassword: mudou.some((m) => WITH_PASSWORD.includes(m.regra)), meanwhile: base && base !== now.version ? diffRules(rulesOf(base), now.values).map(hide) : [] };
}
/**
 * Salva uma versão, mesmo mudando várias regras. values: só o que muda. base: a versão que a pessoa abriu. by: quem.
 * Recusa como a API: 409 regra-mudou { version, mudou }, 422 nada-mudou, pede-senha, senha-incorreta, 400 dado-invalido { campo }.
 * Use com act("publishRules", publishRules, dados).
 */
export async function publishRules({ base, values, reason = "", password = "", by = "Equipe" }) {
  if (LIVE) { try { const r = await sendRules({ base, values, reason: reason.trim(), password }); await load("admin"); return r; } catch (e) { if (e.code === "regra-mudou") load("admin"); throw e; } }
  await new Promise((r) => setTimeout(r, 500));
  const write = () => {
    state = read(); // outra aba pode ter salvado enquanto este pedido andava
    const { version, mudou, erro, needsPassword, meanwhile } = previewRules({ base, values });
    if (!reason.trim()) throw fail("dado-invalido", 400, "Conte o motivo da troca.", { campo: "motivo" });
    if (meanwhile.length || (base && base !== version)) throw fail("regra-mudou", 409, "Outra pessoa trocou as regras enquanto você editava. Veja o que mudou e salve de novo.", { version, mudou: meanwhile });
    if (!mudou.length) throw fail("nada-mudou", 422, "Nenhuma regra mudou.");
    if (erro) throw fail("dado-invalido", 400, erro.text, { campo: erro.rule });
    // Como na API: esperam o advogado e o contador. A primeira também espera o texto de quem trabalha.
    if (values.FEE_FROM === "desconto_trabalhador" && last().values.FEE_FROM !== values.FEE_FROM) throw fail("nao-liberado", 422, "Descontar a taxa de quem trabalha ainda não está liberado.", { campo: "FEE_FROM" });
    if (values.GATEWAY_FEE_BY === "empresa" && last().values.GATEWAY_FEE_BY !== values.GATEWAY_FEE_BY) throw fail("nao-liberado", 422, "Passar a tarifa para a empresa ainda não está liberado.", { campo: "GATEWAY_FEE_BY" });
    if (needsPassword && !password) throw fail("pede-senha", 422, "Para esta troca, digite a sua senha.", { campo: "senha" });
    if (needsPassword && password === WRONG) throw fail("senha-incorreta", 422, "Senha incorreta.", { campo: "senha" });
    const next = join(last().values, values);
    const made = { version: version + 1, values: next, mudou: diffRules(last().values, next), em: new Date().toISOString(), por: by, motivo: reason.trim() };
    const list = [...all(), made];
    try { localStorage.setItem(KEY, JSON.stringify(list.slice(1))); } catch { throw fail("sem-espaco", 507, "Este aparelho está sem espaço livre. Nada mudou."); }
    set(list);
    return { version: made.version, mudou: made.mudou.map(hide) };
  };
  // Duas abas salvando juntas entram em fila.
  return navigator.locks ? navigator.locks.request(KEY, write) : write();
}
/** Demonstração: volta à versão 1 e apaga o histórico deste aparelho. */
export function resetRules() { if (LIVE) return; try { localStorage.removeItem(KEY); } catch {} set(START); }
