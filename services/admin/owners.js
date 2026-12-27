/**
 * Quem entra no painel e quem é dono. Rotas: GET /donos, PUT /donos/:id { dono, senha }, POST /acessos { email, senha } e PUT /acessos/:id { ativo, senha }.
 * Só dono vê e muda, e nunca fica sem nenhum.
 * DEMONSTRAÇÃO: as contas são de exemplo, e as trocas ficam neste aparelho.
 */
import { useSyncExternalStore } from "react";
import { LIVE } from "@/lib/api";
import { fail, ME, record } from "@/services/admin/store";
import { onBase } from "@/services/live/base";
import { link, linkRead } from "@/services/live/ligar";

const KEY = "ponto.donos", WRONG = "errada123";
const FIRST = [
  { id: ME.id, email: ME.email, dono: true, situacao: "ativa" }, { id: "a2", email: "financeiro@exemplo.com", dono: false, situacao: "ativa" },
  { id: "a3", email: "atendimento@exemplo.com", dono: false, situacao: "ativa" }, { id: "a4", email: "antigo@exemplo.com", dono: false, situacao: "desativada" },
];
const subs = new Set(), read = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(v) && v.some((c) => c.dono) ? v : FIRST; } catch { return FIRST; } };
let state = null;
const now = () => (typeof window === "undefined" ? FIRST : (state ??= read())), put = (next) => { state = next; subs.forEach((f) => f()); };
if (typeof window !== "undefined") window.addEventListener("storage", (e) => { if (e.key === KEY || e.key === null) put(read()); });
const subscribe = (f) => { subs.add(f); state = null; return () => subs.delete(f); };
/** Donos primeiro, e depois por e-mail, como a API manda. */
const sorted = (l) => l.toSorted((a, b) => b.dono - a.dono || a.email.localeCompare(b.email));
const NONE = [], shown = linkRead("ownersNow", now, () => NONE);
export const useOwners = () => useSyncExternalStore(LIVE ? (f) => onBase(f, "admin") : subscribe, shown, () => (LIVE ? NONE : FIRST));
export const isMe = (c) => c.id === ME.id;
/** A conta de quem está usando é dona? As partes de dinheiro automático só abrem para dono. */
export const iOwn = (list) => list.some((c) => isMe(c) && c.dono);
export const lastOwner = (list, id) => list.filter((c) => c.dono && c.situacao === "ativa").every((c) => c.id === id);

const can = async (senha) => { await new Promise((r) => setTimeout(r, 500)); const list = read(); if (!iOwn(list)) fail("so-o-dono", "Só um dono muda isto.", 403); if (!senha) fail("pede-senha", "Digite a sua senha."); if (senha === WRONG) fail("senha-incorreta", "Senha incorreta."); return list; };
const keep = (next, acao, c) => { try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { fail("sem-espaco", "Este aparelho está sem espaço livre. Nada mudou.", 507); } put(next); record("donos", acao, [{ id: c.id, nome: c.email }]); return next; };
/** A pessoa cria a própria senha pelo e-mail. */
async function addHere({ email, senha }) {
  const list = await can(senha), to = email.trim().toLowerCase(), old = list.find((c) => c.email === to);
  if (old) fail("ja-tem-acesso", old.situacao === "ativa" ? "Este e-mail já tem acesso ao painel." : "Este e-mail já teve acesso e está desativado. Toque em Reativar na lista.");
  const c = { id: `a-${Date.now()}`, email: to, dono: false, situacao: "ativa" };
  return keep(sorted([...list, c]), "equipe.acesso.criar", c);
}
async function accessHere({ id, ativo, senha }) {
  const list = await can(senha), c = list.find((x) => x.id === id) || fail("nao-existe", "Esta conta não existe mais.", 404);
  if (isMe(c)) fail("voce-mesmo", "Você não pode desativar o próprio acesso."); if (!ativo && c.dono) fail("e-dono", "Esta pessoa é dona do painel. Tire de dono antes de desativar.");
  return keep(list.map((x) => (x.id === id ? { ...x, situacao: ativo ? "ativa" : "desativada" } : x)), ativo ? "equipe.acesso.voltar" : "equipe.acesso.tirar", c);
}
async function setHere({ id, dono, senha }) {
  await new Promise((r) => setTimeout(r, 500));
  const list = read(), c = list.find((x) => x.id === id);
  if (!iOwn(list)) fail("so-o-dono", "Só um dono muda isto.", 403);
  if (!senha) fail("pede-senha", "Digite a sua senha.");
  if (senha === WRONG) fail("senha-incorreta", "Senha incorreta.");
  if (!c) fail("nao-existe", "Esta conta não existe mais.", 404);
  if (dono && c.situacao !== "ativa") fail("conta-desativada", "Esta conta está desativada.");
  if (!dono && lastOwner(list, id)) fail("ultimo-dono", "A equipe precisa de um dono. Escolha outro antes.");
  if (c.dono === dono) return list;
  const next = sorted(list.map((x) => (x.id === id ? { ...x, dono } : x)));
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { fail("sem-espaco", "Este aparelho está sem espaço livre. Nada mudou.", 507); }
  put(next); record("donos", dono ? "equipe.dono.dar" : "equipe.dono.tirar", [{ id, nome: c.email }]);
  return next;
}
export const setOwner = link("setOwner", setHere);
export const addAccess = link("addAccess", addHere);
export const setAccess = link("setAccess", accessHere);
