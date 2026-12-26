/**
 * A Comunidade entre as pessoas: perfil, publicações, comentários, pontos, bloqueio e denúncia.
 * Os nomes dos campos são os da API (/v1/comunidade). Na demonstração fica em settings.mural.pessoas; com a API, quem lê e manda é services/live/comunidade.js.
 *
 * pessoas: { perfil: { nome, lugar, apresentacao, mostra }, dentro, itens: [{ id, pai, assunto, texto, foto, em, situacao, motivo, contestacao, recebidos }],
 *            pontos: { item: true }, visto, bloqueados: [perfil], denunciados: [item ou perfil], caso, parada }
 * `pontos`: os que dei. `recebidos`: quando chegou cada ponto nos meus. `visto`: a última vez que a Comunidade abriu.
 */
import { LIVE } from "@/lib/api";
import { wrongText } from "@/lib/community";
import { mineOnAir, myPoints, newPoints, pointsOfSample, samplesOf, talkOf as from } from "@/lib/communityPoints";
import { PEOPLE } from "@/lib/communitySamples";
import { face } from "@/lib/faces";
import { COMMUNITY } from "@/lib/rules";
import { mineOf } from "@/lib/worker";
import { configNow } from "@/services/config";
import { allowedLive, blockedLive, mineLive, personLive, summaryLive, visitLive, waitingLive, wallLive } from "@/services/live/comunidade";
import { link } from "@/services/live/ligar";
import { getSnapshot, pauseOf } from "@/services/missions";
import { keep } from "@/services/money";
import { needPart } from "@/services/parts";
import { workerStore } from "@/services/settings";

const refuse = (code, message, status = 422) => Object.assign(new Error(message), { code, status });
const get = () => from(workerStore.get());
const put = (patch) => keep({ mural: { ...workerStore.get().mural, pessoas: { ...get(), ...patch } } });
const set = () => configNow().comunidade;
export const ME_THERE = "eu";
export const HIDDEN = { foto: false, lugar: false, funcoes: false, conquistas: false, pontos: true };

const WHY = {
  suspensa: "Suas reservas estão suspensas. Por enquanto, você só pode ler a Comunidade.", verificacao: "Sua conta está em verificação. Por enquanto, você só pode ler a Comunidade.",
  off: "A Comunidade está em pausa. Dá para ler, e publicar volta em breve.", nada: "A Comunidade não está aberta para a sua conta agora. Se precisar, fale com o suporte.",
};
/** O que posso: { pode: "publicar" | "ler" | "nada", porque }. Vale a regra mais apertada. */
export function allowed(s, paused) {
  if (LIVE) { const a = allowedLive(); return COMMUNITY || a.pode !== "publicar" ? a : { pode: "ler", porque: WHY.off }; } // desligada em Sistema, a API lê e recusa o que é novo
  const c = set(), on = [paused && "suspensa", s.verificacao && "verificacao"].filter(Boolean), p = from(s);
  if (on.some((k) => c[k] === "nada")) return { pode: "nada", porque: WHY.nada };
  const read = on.find((k) => c[k] === "ler");
  if (read) return { pode: "ler", porque: WHY[read] };
  if (p.parada) return { pode: "ler", porque: p.parada, parada: true };
  return COMMUNITY ? { pode: "publicar", porque: "" } : { pode: "ler", porque: WHY.off };
}
const doneBy = (data) => (LIVE ? data.worker.done : mineOf(data.missions).filter(({ me }) => me.status === "finalizada").length); // a API conta também as antigas
const needMissions = (data) => { const n = set().missoesParaPublicar; return n > 0 && doneBy(data) < n ? (n === 1 ? "Você publica depois da primeira missão. Já dá para comentar." : `Você publica depois de ${n} missões. Já dá para comentar.`) : ""; };
export const publishLock = needMissions;

const person = (id) => PEOPLE.find((p) => p.id === id);
const author = (x, p) => ({ id: x.id, nome: x.nome, foto: x.rosto ? face(x.nome) : "", eu: false, pontos: x.semPontos ? null : pointsOfSample(x.id, p, samples(p)) });
const myself = (s) => { const p = from(s), m = p.perfil?.mostra; return { id: ME_THERE, nome: p.perfil?.nome || "Você", foto: m?.foto ? s.foto : "", eu: true, pontos: m?.pontos ? myPoints(p, samples(p)[0]) : null }; };
const past = (min, now) => new Date(now - min * 60000).toISOString();
const samples = (p) => samplesOf(p, set().limites);

/** O mural pronto para a tela, do mais novo para o mais antigo. */
export function wall(s, now = Date.now()) {
  if (LIVE) return wallLive();
  const p = from(s), hide = new Set(p.bloqueados), me = myself(s), [posts, replies] = samples(p), who = Object.fromEntries(PEOPLE.map((x) => [x.id, author(x, p)]));
  const when = (x) => { const own = x.depois && p.itens.find((i) => i.id === x.pai); return own ? past(-x.depois, Date.parse(own.em)) : past(x.min || 0, now); };
  const others = (list) => list.filter((x) => !hide.has(x.de)).map((x) => ({ id: x.id, pai: x.pai, assunto: x.assunto, texto: x.texto, foto: x.foto || "", em: when(x), autor: who[x.de], pontos: (x.pontos || 0) + (p.pontos[x.id] ? 1 : 0), meuPonto: !!p.pontos[x.id] }));
  const mine = mineOnAir(p, posts).map(({ recebidos = [], ...i }) => ({ ...i, foto: i.foto || "", autor: me, pontos: recebidos.length, meuPonto: false }));
  const said = [...others(replies), ...mine.filter((i) => i.pai)].sort((a, b) => a.em.localeCompare(b.em));
  return [...mine.filter((i) => !i.pai), ...others(posts)].sort((a, b) => b.em.localeCompare(a.em)).map((x) => ({ ...x, comentarios: said.filter((r) => r.pai === x.id) }));
}
const RECENT = 2;
/** O bloco da Comunidade no Início, no formato de GET /v1/comunidade/resumo. Ler daqui não conta como visita. */
export function communitySummary(s) {
  if (LIVE) return summaryLive();
  const { pode } = allowed(s, !!pauseOf(getSnapshot())), p = from(s), none = { pontos: 0, pontosNovos: 0, respostasNovas: 0 };
  if (!COMMUNITY || pode === "nada") return { ligada: false, pode, dentro: false, ...none, recentes: [] };
  const all = wall(s), [posts] = samples(p);
  const mineNow = p.dentro && { pontos: myPoints(p, posts), pontosNovos: newPoints(p, posts).n, respostasNovas: all.filter((x) => x.autor.eu).flatMap((x) => x.comentarios).filter((r) => !r.autor.eu && r.em > p.visto).length };
  return { ligada: true, pode, dentro: p.dentro, ...none, ...mineNow, recentes: all.filter((x) => !x.autor.eu).slice(0, RECENT).map(({ id, autor, texto, em, pontos, comentarios }) => ({ id, autor: { nome: autor.nome, foto: autor.foto }, texto, em, pontos, comentarios: comentarios.length })) };
}
/** O que escrevi e espera a equipe, ou saiu. */
export const waiting = (s) => (LIVE ? waitingLive() : from(s).itens.filter((i) => i.situacao !== "publicada"));
export const mine = (s) => { if (LIVE) return mineLive(s); const p = from(s); return { ...p, foto: p.perfil?.mostra.foto ? s.foto : "", total: myPoints(p, samples(p)[0]) }; };
export const blockedPeople = (s) => (LIVE ? blockedLive() : from(s).bloqueados.map((id) => ({ id, nome: person(id).nome })));
/** Só o que a pessoa ligou. `facts`: { funcoes, conquistas }, contados pela tela com os dados da pessoa. */
export function personOf(id, s, facts) {
  if (LIVE) return personLive(id, s, facts);
  if (id !== ME_THERE) { const p = person(id); return { ...author(p, from(s)), lugar: p.lugar, apresentacao: p.apresentacao, funcoes: p.funcoes, conquistas: p.conquistas }; }
  const { perfil: p } = from(s), m = p.mostra;
  return { ...myself(s), lugar: m.lugar ? p.lugar : "", apresentacao: p.apresentacao, funcoes: m.funcoes ? facts.funcoes : [], conquistas: m.conquistas ? facts.conquistas : [] };
}

const need = (text, max, min) => { const bad = wrongText(text, max, min); if (bad) throw refuse("dado-invalido", bad, 400); return text.trim(); };
const optional = (text, max) => (text.trim() ? need(text, max) : "");
const inside = () => { needPart(COMMUNITY); if (!get().dentro) throw refuse("comunidade-entrar", "Entre na Comunidade para participar."); };
/** Entrar, voltar ou mudar o que aparece. */
function saveThereNow({ nome, lugar, apresentacao, mostra }) {
  needPart(COMMUNITY);
  const l = set().limites;
  put({ dentro: true, perfil: { nome: need(nome, l.nome, 2), lugar: optional(lugar, l.lugar), apresentacao: optional(apresentacao, l.apresentacao), mostra: { ...HIDDEN, ...mostra } } });
}
function leaveThereNow() { put({ dentro: false }); }
const today = (list, now) => list.filter((i) => now - Date.parse(i.em) < 86400000).length;
function publishNow({ assunto, texto, foto }) {
  inside();
  const c = set(), p = get(), limpo = need(texto, c.limites.publicacao);
  if (today(p.itens.filter((i) => !i.pai), Date.now()) >= c.limites.publicacoesPorDia) throw refuse("limite", "Você já publicou bastante hoje. Volte amanhã.", 429);
  put({ itens: [{ id: `e${Date.now()}`, pai: "", assunto, texto: limpo, foto: foto || "", em: new Date().toISOString(), situacao: c.publicacaoPassaAntes ? "analise" : "publicada", motivo: "" }, ...p.itens] });
}
function commentNow(pai, texto) {
  inside();
  const c = set(), p = get(), limpo = need(texto, c.limites.comentario);
  if (today(p.itens.filter((i) => i.pai), Date.now()) >= c.limites.comentariosPorDia) throw refuse("limite", "Você já comentou bastante hoje. Volte amanhã.", 429);
  put({ itens: [{ id: `e${Date.now()}`, pai, assunto: "", texto: limpo, foto: "", em: new Date().toISOString(), situacao: c.comentarioPassaAntes ? "analise" : "publicada", motivo: "" }, ...p.itens] });
}
/** Um ponto por pessoa. Tirar vale sempre, até com a Comunidade desligada. */
function givePointNow(id, yes) {
  const p = get(), { [id]: _, ...rest } = p.pontos;
  if (yes) inside();
  if (yes && p.itens.some((i) => i.id === id)) throw refuse("comunidade-seu", "Isto é seu. O ponto vem das outras pessoas.");
  put({ pontos: yes ? { ...rest, [id]: true } : rest });
}
/** Abrir a Comunidade zera as novidades. */
export function visit() { if (LIVE) return visitLive(); if (get().dentro) put({ visto: new Date().toISOString() }); }
function eraseNow(id) { const p = get(); put({ itens: p.itens.filter((i) => i.id !== id && i.pai !== id) }); }
function blockNow(id, yes) { const p = get(), rest = p.bloqueados.filter((x) => x !== id); put({ bloqueados: yes ? [...rest, id] : rest }); }
function reportNow({ id }) { const p = get(); put({ denunciados: [...new Set([...p.denunciados, id])] }); }
function appealNow(id, texto) {
  need(texto, 400, 10);
  const p = get();
  put({ itens: p.itens.map((i) => (i.id === id ? { ...i, contestacao: { situacao: "aberta", resposta: "" } } : i)) });
}

export const saveThere = link("saveCommunity", saveThereNow);
export const leaveThere = link("leaveCommunity", leaveThereNow);
export const publish = link("publishPost", publishNow);
export const comment = link("commentPost", commentNow);
export const givePoint = link("givePoint", givePointNow);
export const erase = link("erasePost", eraseNow);
export const block = link("blockPerson", blockNow);
export const report = link("reportPost", reportNow);
export const appeal = link("appealPost", appealNow);

/** Demonstração: "", "vazia", "cheia" ou "respostas". */
export const communityCase = (s) => from(s).caso;
const ANSWERS = [
  { id: "z1", pai: "", assunto: "conversa", texto: "Alguém sabe um lugar bom para almoçar perto do Centro?", foto: "", situacao: "publicada", motivo: "", chegaram: [15, 11, 9, 6, 2] },
  { id: "z2", pai: "", assunto: "trabalho", texto: "Na loja da avenida o estoque fica sempre aberto.", foto: "", situacao: "retirada", motivo: "Conta como é a segurança de uma loja." },
  { id: "z3", pai: "", assunto: "cuidado", texto: "Tênis com sola firme salva o fim do dia.", foto: "", situacao: "analise", motivo: "" },
];
export function demoCommunity(caso) {
  const p = get(), rest = p.itens.filter((i) => !ANSWERS.some((a) => a.id === i.id)), on = caso === "respostas", made = p.perfil?.exemplo;
  put({ caso, ...(on && { visto: "" }), itens: on ? [...ANSWERS.map(({ chegaram = [], ...a }, i) => ({ ...a, em: past(20 + i * 60, Date.now()), recebidos: chegaram.map((min) => past(min, Date.now())) })), ...rest] : rest, ...(on ? { dentro: true, perfil: p.perfil || { nome: "Marina", lugar: "", apresentacao: "", mostra: HIDDEN, exemplo: true } } : made && { dentro: false, perfil: null }) });
}
