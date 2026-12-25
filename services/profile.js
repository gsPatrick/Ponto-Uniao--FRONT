/**
 * O que a pessoa conta sobre ela e pede para a nossa equipe: perfil, contato, agenda, avaliações, camiseta e dicas.
 * Os dados têm o formato da API; ligar a API muda só este arquivo.
 *
 * notasContestadas: { id, motivo, texto, data, situacao: "analise" | "aceita" | "negada", resposta, role, date, stars, place }
 * camiseta: { tamanho, modo, estado, em, motivo }   mural.dicas: { id, texto, data, situacao, motivo }
 */
import { today } from "@/lib/missions";
import { DEMO_CODE } from "@/services/auth";
import { keep } from "@/services/money";
import { workerStore } from "@/services/settings";

const refuse = (code, message, status) => Object.assign(new Error(message), { code, status });
const get = () => workerStore.get();

/** Só o que mudou. */
export function saveProfile(patch) { keep(patch); }
export function saveAgenda(bloqueados) { keep({ bloqueados }); }

/** E-mail e celular pedem a senha e um código. O código do celular vai para o e-mail atual, enquanto não há SMS. */
export function sendContactCode(id, value) {
  if (value === get()[id]) throw refuse("mesmo-contato", id === "email" ? "Este já é o seu e-mail." : "Este já é o seu celular.", 422);
}
export function confirmContact(id, value, code) {
  if (code !== DEMO_CODE) throw refuse("codigo-incorreto", "Código incorreto. Confira os números e tente de novo.", 400);
  keep({ [id]: value });
}

export function contestReview({ id, role, date, stars, place }, motivo, texto) { keep({ notasContestadas: [{ id, motivo, texto, data: today(), situacao: "analise", resposta: "", role, date, stars, place }, ...get().notasContestadas] }); }
export function withdrawReview(id) { keep({ notasContestadas: get().notasContestadas.filter((c) => c.id !== id) }); }

export function orderShirt(tamanho, modo) { keep({ camiseta: { tamanho, modo, estado: "pedida", em: today() } }); }
export function cancelShirt() { keep({ camiseta: null }); }

const mural = () => ({ reacoes: {}, dicas: [], ...get().mural });
export function sendTip(texto) { const m = mural(); keep({ mural: { ...m, dicas: [{ id: `s${Date.now()}`, texto, data: today(), situacao: "analise" }, ...m.dicas] } }); }
export function withdrawTip(id) { const m = mural(); keep({ mural: { ...m, dicas: m.dicas.filter((d) => d.id !== id) } }); }

/* Situações de exemplo, para Simular. */
const NO = "Este motivo é um exemplo.";
export const demoShirtRefused = (on) => keep({ camiseta: on ? { tamanho: "GG", modo: "retirada", estado: "recusada", em: today(), motivo: `O tamanho GG acabou. ${NO}` } : null });
const TIPS = [
  { id: "exemplo-publicada", texto: "Leve uma garrafa de água cheia. Nem toda loja tem bebedouro perto.", situacao: "publicada" },
  { id: "exemplo-recusada", texto: "Na loja do centro, fale direto com o gerente.", situacao: "recusada", motivo: `Ela aponta uma loja e uma pessoa. ${NO}` },
];
const sample = (list) => (list || []).some((x) => x.id.startsWith("exemplo-"));
export const hasTipAnswers = (s) => sample(s.mural?.dicas);
export const demoTips = (on) => { const m = mural(); keep({ mural: { ...m, dicas: [...(on ? TIPS.map((t) => ({ ...t, data: today() })) : []), ...m.dicas.filter((d) => !d.id.startsWith("exemplo-"))] } }); };
/** Avaliações contestadas e já respondidas. list: as avaliações da pessoa. */
export const hasReviewAnswers = (s) => s.notasContestadas.some((c) => c.exemplo);
export function demoReviewAnswers(on, list = []) {
  const rest = get().notasContestadas.filter((c) => !c.exemplo);
  const [kept] = list;
  if (!on || !kept) return keep({ notasContestadas: rest });
  const base = { data: today(), texto: "", exemplo: true };
  keep({ notasContestadas: [
    { ...base, id: "exemplo-aceita", motivo: "A nota foi por engano", situacao: "aceita", resposta: "A loja confirmou o engano. A nota saiu da sua conta.", role: kept.role, date: kept.date, stars: 2, place: kept.place },
    { ...base, id: kept.id, motivo: "O comentário não é verdade", situacao: "negada", resposta: "O registro da missão confirma o que a loja contou.", role: kept.role, date: kept.date, stars: kept.stars, place: kept.place },
    ...rest.filter((c) => c.id !== kept.id),
  ] });
}
