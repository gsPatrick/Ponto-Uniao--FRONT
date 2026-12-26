/**
 * Os pontos da Comunidade na demonstração: um por pessoa em cada publicação ou comentário, nunca no que é dela.
 * Não mudam a Pontuação de 0 a 100 nem as missões. Mesma conta de features/comunidade/pontos.service.js, na API.
 */
import { pointsText } from "@/lib/community";
import { manyPosts, manyReplies, POSTS, REPLIES, TO_ME } from "@/lib/communitySamples";

const EMPTY = { perfil: null, dentro: false, itens: [], pontos: {}, bloqueados: [], denunciados: [], caso: "", parada: "", visto: "" };
/** O que está guardado no aparelho. As reações de antes (`reacoes`) viram pontos, sem as que a pessoa deu em si mesma. */
export function talkOf(s) {
  const { reacoes = {}, ...p } = { ...EMPTY, ...s.mural?.pessoas }, own = new Set(p.itens.map((i) => i.id));
  const pontos = Object.fromEntries([...Object.keys(reacoes), ...Object.keys(p.pontos)].filter((id) => !own.has(id)).map((id) => [id, true]));
  return { ...p, pontos, perfil: p.perfil && { ...p.perfil, mostra: { pontos: true, ...p.perfil.mostra } } };
}
/** [publicações, comentários] de exemplo, conforme a demonstração. */
export const samplesOf = (p, limits) => (p.caso === "vazia" ? [[], []] : p.caso === "cheia" ? [manyPosts(limits.publicacao), manyReplies(limits.comentario)] : [POSTS, p.caso === "respostas" ? [...REPLIES, ...TO_ME] : REPLIES]);
/** Os meus que estão no ar. Comentário some com a conversa dele. */
export function mineOnAir(p, posts) {
  if (!p.dentro || p.parada) return [];
  const up = p.itens.filter((i) => i.situacao === "publicada"), there = new Set([...posts.map((x) => x.id), ...up.filter((i) => !i.pai).map((i) => i.id)]);
  return up.filter((i) => !i.pai || there.has(i.pai));
}
const got = (i) => i.recebidos || [];
export const myPoints = (p, posts) => mineOnAir(p, posts).reduce((t, i) => t + got(i).length, 0);
/** O que uma pessoa de exemplo recebeu, com os meus. */
export const pointsOfSample = (who, p, [posts, replies]) => [...posts, ...replies].filter((x) => x.de === who).reduce((t, x) => t + (x.pontos || 0) + (p.pontos[x.id] ? 1 : 0), 0);
/** O que chegou desde a última visita: { n, onde }. `onde` começa a frase do aviso. */
export function newPoints(p, posts) {
  const fresh = mineOnAir(p, posts).map((i) => ({ i, n: got(i).filter((em) => em > p.visto).length })).filter((x) => x.n);
  return { n: fresh.reduce((t, x) => t + x.n, 0), onde: fresh.length > 1 ? "O que você escreveu" : fresh[0]?.i.pai ? "Seu comentário" : "Sua publicação" };
}
/** Uma linha só no sino, com o total. O id muda com a conta: ponto novo acende de novo. */
export function pointsNotice(s, limits) {
  const p = talkOf(s), { n, onde } = newPoints(p, samplesOf(p, limits)[0]);
  return n ? [{ id: `pontos-${p.visto}-${n}`, title: `${onde} recebeu ${pointsText(n)}`, text: "São pontos da Comunidade. Eles não mudam a sua Pontuação." }] : [];
}
