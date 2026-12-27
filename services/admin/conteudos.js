/**
 * Textos, listas, contatos e documentos que a equipe troca em Sistema. Rotas: /conteudos, /emails, /avisos. O que é cada um está em lib/admin/content.js.
 * Na demonstração, fica neste aparelho, em versões, e o que as pessoas veem vai junto para services/config.js: as duas áreas e o site mudam na hora.
 */
import { useSyncExternalStore } from "react";
import { CONTENT, contentProblem, legalPatch, legalWhere } from "@/lib/admin/content";
import { feesOf } from "@/lib/admin/textCheck";
import arrumar from "@/lib/config/arrumar";
import INICIAL from "@/lib/config/inicial";
import { configNow, onConfig, publishConfig } from "@/services/config";
import { rulesNow } from "@/services/rules";
import { LIVE } from "@/lib/api";
import { onBase } from "@/services/live/base";
import { pastNow, viewNow } from "@/services/live/conteudos";
import { link } from "@/services/live/ligar";

/** Manda para o próprio admin o e-mail como está na tela, mesmo sem salvar. Devolve { enviado, para }. */
export const testEmail = link("testEmail", async () => { await new Promise((r) => setTimeout(r, 500)); return { enviado: true, para: "admin@exemplo.com" }; });

/** Nenhuma fila: aqui ninguém espera a equipe. */
export const queues = () => ({});

const KEY = "ponto.conteudos", KEEP = 80, WRONG = "errada123";
const EMPTY = { valores: {}, versoes: [] }, BASE = arrumar(INICIAL);
const fail = (code, status, message, extra) => Object.assign(new Error(message), { code, status, ...extra }), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
let state = null;
const subs = new Set();
const read = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); return v?.valores && Array.isArray(v.versoes) ? v : EMPTY; } catch { return EMPTY; } };
const now = () => (typeof window === "undefined" ? EMPTY : (state ??= read()));
const set = (next) => { state = next; subs.forEach((f) => f()); };
if (typeof window !== "undefined") window.addEventListener("storage", (e) => { if (e.key === KEY || e.key === null) set(read()); });
const subscribe = (fn) => { subs.add(fn); return () => subs.delete(fn); };

const firsts = new Map(), first = (id) => { if (!firsts.has(id)) firsts.set(id, CONTENT[id].first(BASE)); return firsts.get(id); };
const seeIn = (valores) => (id) => valores[id] ?? first(id);
export const contentNow = (id) => (LIVE ? viewNow().value(id) : seeIn(now().valores)(id));
/** Os motivos ligados agora, prontos para o Decide: [[id, nome, texto]]. */
export const reasonsNow = (id, grupo) => contentNow(id).filter((i) => i.on && (!grupo || i.grupo === grupo)).map((i) => [i.id, i.name, i.text]);
/** { version, value(id), versions }. */
const views = new WeakMap(), view = (s) => { if (!views.has(s)) views.set(s, { version: s.versoes.at(-1)?.versao ?? 0, value: seeIn(s.valores), versions: s.versoes }); return views.get(s); };
const listen = LIVE ? (fn) => onBase(fn, "admin") : subscribe, shown = LIVE ? viewNow : () => view(now()), before = LIVE ? viewNow : () => view(EMPTY);
export const useContent = () => useSyncExternalStore(listen, shown, before);
/** [{ versao, em, por, motivo, mudou: [{ conteudo, itens: [{ name, from, to }], antes }] }], da mais nova à mais antiga. */
export const contentHistory = () => (LIVE ? pastNow() : now().versoes.toReversed());

/**
 * Salva de uma vez tudo o que mudou. values: { id: valor inteiro }. Recusa como a API: 409 conteudo-mudou, 422 nada-mudou, pede-senha, senha-incorreta, 400 dado-invalido.
 * Use com act("publishContent", publishContent, dados).
 */
async function publishHere({ base, values, reason = "", password = "", by = "Equipe" }) {
  await new Promise((r) => setTimeout(r, 400));
  const write = () => {
    const s = read(), see = seeIn(s.valores), version = s.versoes.at(-1)?.versao ?? 0, ids = Object.keys(values).filter((id) => !same(values[id], see(id)));
    if (!reason.trim()) throw fail("dado-invalido", 400, "Conte o motivo da troca.", { campo: "motivo" });
    if (base !== undefined && base !== version && s.versoes.some((v) => v.versao > base && v.mudou.some((m) => ids.includes(m.conteudo)))) throw fail("conteudo-mudou", 409, "Outra pessoa trocou isto enquanto você editava. Veja como ficou e salve de novo.");
    if (!ids.length) throw fail("nada-mudou", 422, "Nada mudou.");
    const extra = { fees: feesOf(rulesNow().values) };
    for (const id of ids) { const erro = contentProblem(id, values[id], extra); if (erro) throw fail("dado-invalido", 400, erro, { campo: id }); }
    if (ids.some((id) => CONTENT[id].password)) { if (!password) throw fail("pede-senha", 422, "Digite a sua senha.", { campo: "senha" }); if (password === WRONG) throw fail("senha-incorreta", 422, "Senha incorreta.", { campo: "senha" }); }
    const valores = { ...s.valores, ...Object.fromEntries(ids.map((id) => [id, values[id]])) }, next = seeIn(valores), em = new Date().toISOString();
    const legal = Object.fromEntries(ids.filter((id) => CONTENT[id].doc).map((id) => [id.slice(6), { doc: values[id], where: legalWhere(see(id), values[id]) }]));
    const mudou = ids.map((conteudo) => ({ conteudo, itens: CONTENT[conteudo].say(see(conteudo), values[conteudo]), antes: see(conteudo) }));
    const saved = { valores, versoes: [...s.versoes, { versao: version + 1, em, por: by, motivo: reason.trim(), mudou }].slice(-KEEP) }, old = localStorage.getItem(KEY);
    try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { throw fail("sem-espaco", 507, "Este aparelho está sem espaço livre. Nada mudou."); }
    // As telas das pessoas: cada conteúdo diz o pedaço dele, um por cima do outro.
    const join = (a, b) => { const out = { ...a }; for (const [k, v] of Object.entries(b)) out[k] = { ...out[k], ...v }; return out; };
    let config = configNow(), patch = {};
    const add = (p) => { patch = join(patch, p); config = join(config, p); };
    for (const id of ids) { const p = CONTENT[id].patch?.(values[id], next); if (p) add(p(config)); }
    const state = ids.includes("legal.situacao");
    if (Object.keys(legal).length || state) add({ textos: legalPatch(legal, config, em, state && !values["legal.situacao"].minuta) });
    if (Object.keys(patch).length) try { publishConfig(patch); } catch (e) { if (old === null) localStorage.removeItem(KEY); else localStorage.setItem(KEY, old); throw e; }
    set(saved);
    return { version: version + 1 };
  };
  return navigator.locks ? navigator.locks.request(KEY, write) : write();
}
export const publishContent = link("publishContent", publishHere);
// "Recomeçar a demonstração" volta a configuração ao começo e apaga estas versões junto (services/config.js, resetConfig).
if (typeof window !== "undefined") onConfig(() => { if (state && state !== EMPTY && !localStorage.getItem(KEY)) set(EMPTY); });
