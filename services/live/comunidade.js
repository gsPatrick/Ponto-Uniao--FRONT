/**
 * A Comunidade com a API: o mural, o meu perfil e o que cada toque manda. services/community.js entrega às telas no mesmo formato da demonstração.
 * Os comentários só são buscados quando a conversa abre: até lá a tela só precisa saber quantos são.
 */
import { api } from "@/lib/api";
import { explain } from "@/lib/problems";
import { firstPage, next, pagesOf, src } from "@/services/live/endereco";
import { sendTo } from "@/services/live/enviar";
import { resource } from "@/services/live/espiar";

const AREA = "autonomo", ME = "eu", MOST = 4; // 200 publicações: as mais novas
const EU = resource("/comunidade/eu"), RESUMO = resource("/comunidade/resumo"), PAGE = resource((at) => `/comunidade/publicacoes?limite=50${next(at)}`);
const ONE = resource((id) => `/comunidade/publicacoes/${id}`), PERSON = resource((id) => `/comunidade/perfis/${id}`);
const REPLIES = resource((id) => `/comunidade/publicacoes/${id}/comentarios?limite=50`, { empty: [], all: true, map: (r) => r.itens });

const list = (v) => (Array.isArray(v) ? v.filter(Boolean) : []);
const known = new Set(); // publicações e comentários que passaram por aqui; o resto é perfil
const author = (a) => ({ ...a, id: a?.eu ? ME : a?.id ?? "", nome: a?.nome || "Pessoa", foto: src(a?.foto), eu: !!a?.eu, pontos: a?.pontos ?? null });
const item = (x) => { known.add(x.id); return { ...x, texto: x.texto ?? "", em: x.em ?? "", assunto: x.assunto ?? "", foto: src(x.foto), pontos: x.pontos ?? 0, meuPonto: !!x.meuPonto, autor: author(x.autor) }; };
const opened = new Set();
/** Uma lista que só busca quando alguém lê os itens. */
function talk(id, n) {
  const read = () => { opened.add(id); return list(REPLIES.now(id)).filter((r) => !r.situacao || r.situacao === "publicada").map((r) => ({ ...item(r), pai: id })); };
  return { get length() { return opened.has(id) && !REPLIES.state(id).loading ? read().length : Number(n) || 0; }, slice: (...a) => read().slice(...a), some: (f) => read().some(f), map: (f) => read().map(f) };
}
const post = (x) => ({ ...item(x), pai: "", comentarios: talk(x.id, x.comentarios) });

const wanted = () => (typeof window === "undefined" ? "" : new URLSearchParams(window.location.search).get("publicacao") ?? "");
export function wallLive() {
  const all = pagesOf(PAGE, MOST), id = wanted(), extra = id && !all.some((p) => p.id === id) && ONE.now(id);
  return [...all, ...(extra ? [extra] : [])].map(post);
}
const NOBODY = { foto: false, lugar: false, funcoes: false, conquistas: false, pontos: true };
export function allowedLive() {
  const { value, error } = EU.state();
  return value ? { pode: value.pode ?? "ler", porque: value.porque ?? "" } : { pode: "ler", porque: error ? explain(error).text : "" };
}
export function mineLive(s) {
  const me = EU.now(), p = me?.perfil, perfil = p ? { ...p, nome: p.nome ?? "", lugar: p.lugar ?? "", apresentacao: p.apresentacao ?? "", mostra: { ...NOBODY, ...p.mostra } } : null;
  return { perfil, dentro: !!(me?.entrou && perfil), foto: perfil?.mostra.foto ? s.foto : "", total: me?.pontos ?? 0 };
}
export const waitingLive = () => list(EU.now()?.minhas).map((i) => { known.add(i.id); return { ...i, foto: src(i.foto) }; });
export const blockedLive = () => list(EU.now()?.bloqueadas);
const names = (l) => list(l).map((x) => (typeof x === "string" ? x : x.nome)).filter(Boolean);
/** O perfil de outra pessoa chega depois de a folha abrir: até lá, o que o mural já dizia dela. */
export function personLive(id, s, facts) {
  if (id === ME) { const { perfil: p, foto, total } = mineLive(s), m = p?.mostra ?? NOBODY; return { id, nome: p?.nome || "Você", foto, eu: true, pontos: m.pontos ? total : null, lugar: m.lugar ? p.lugar : "", apresentacao: p?.apresentacao ?? "", funcoes: m.funcoes ? facts.funcoes : [], conquistas: m.conquistas ? facts.conquistas : [] }; }
  const p = PERSON.now(id) ?? wallLive().find((x) => x.autor.id === id)?.autor ?? { id };
  return { ...author(p), lugar: p.lugar ?? "", apresentacao: p.apresentacao ?? "", funcoes: names(p.funcoes), conquistas: names(p.conquistas) };
}
const OFF = { ligada: false, pode: "nada", dentro: false, pontos: 0, pontosNovos: 0, respostasNovas: 0, recentes: [] };
export function summaryLive() {
  const r = RESUMO.now();
  return r ? { ...OFF, ...r, recentes: list(r.recentes).map((x) => ({ ...x, texto: x.texto ?? "", em: x.em ?? "", pontos: x.pontos ?? 0, comentarios: x.comentarios ?? 0, autor: { nome: x.autor?.nome || "Pessoa", foto: src(x.autor?.foto) } })) } : OFF;
}
export const communityScreens = {
  "/autonomo": [RESUMO],
  "/autonomo/comunidade": [EU, firstPage(PAGE), () => ({ state: () => (wanted() ? ONE.state(wanted()) : { loading: false }) })],
};

/** A publicação pode ter saído do mural: a conversa que ninguém está lendo não é pedida de novo. A aberta volta a entrar ao ser desenhada. */
const shut = () => { opened.clear(); };
const itemPath = (id) => `/comunidade/itens/${id}`;
export const communityActions = {
  saveCommunity: { send: ({ nome, lugar, apresentacao, mostra }) => ["PUT", "/comunidade/eu", { nome, lugar, apresentacao, mostra: Object.fromEntries(Object.keys(NOBODY).map((k) => [k, !!(mostra?.[k] ?? NOBODY[k])])) }] },
  leaveCommunity: { send: () => ["DELETE", "/comunidade/eu"] },
  publishPost: { run: async (call, { assunto, texto, foto }) => { const sent = foto && await sendTo(AREA, ["POST", "/comunidade/fotos"], { src: foto }); return call("POST", "/comunidade/publicacoes", { assunto, texto, ...(sent && { foto: sent.id }) }); } },
  commentPost: { send: (id, texto) => ["POST", `/comunidade/publicacoes/${id}/comentarios`, { texto }] },
  givePoint: { send: (id, yes) => [yes ? "PUT" : "DELETE", `${itemPath(id)}/ponto`] },
  erasePost: { send: (id) => ["DELETE", itemPath(id)], back: shut },
  blockPerson: { send: (id, yes) => [yes ? "PUT" : "DELETE", `/comunidade/perfis/${id}/bloqueio`], back: shut },
  reportPost: { send: ({ id, motivo, texto }) => ["POST", "/comunidade/denuncias", { tipo: known.has(id) ? "item" : "perfil", id, motivo, texto: (texto ?? "").trim() }] },
  appealPost: { send: (id, texto) => ["POST", "/comunidade/contestacoes", { id, texto }] },
};
/** Abrir a Comunidade zera as novidades. Se não chegar, a próxima visita zera: não é assunto para a pessoa. */
export function visitLive() { if (EU.now()?.entrou) api("POST", "/comunidade/visita", null, { area: AREA }).catch(() => {}); }
