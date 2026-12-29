/**
 * O que a pessoa conta sobre ela e pede para a nossa equipe: perfil, contato, agenda, avaliações, camiseta e dicas.
 * Os dados têm o formato da API: com ela, cada ação e cada campo seguem o que está em services/live/acoes/autonomo.js.
 *
 * notasContestadas: { id, motivo, texto, data, situacao: "analise" | "aceita" | "negada", resposta, role, date, stars, place }
 * camiseta: { tamanho, modo, estado, em, motivo, valor, entrega, total, prazo }   mural.dicas: { id, texto, data, situacao, motivo }
 */
import { addDays, today } from "@/lib/missions";
import { LIVE } from "@/lib/api";
import { PROOF_DAYS } from "@/lib/rules";
import { shirtCost } from "@/lib/shirt";
import { needPart } from "@/services/parts";
import { rulesNow } from "@/services/rules";
import { addWorkdays } from "@/lib/workdays";
import { DEMO_CODE } from "@/services/auth";
import { link } from "@/services/live/ligar";
import { keep } from "@/services/money";
import { editData } from "@/services/missions";
import { workerStore } from "@/services/settings";

const refuse = (code, message, status) => Object.assign(new Error(message), { code, status });
const get = () => workerStore.get();

/** Só o que mudou. */
export function saveProfile(patch) { keep(patch); }
export function saveAgenda(bloqueados) { keep({ bloqueados }); }

/** E-mail e celular pedem a senha e um código. O código do celular vai para o e-mail atual, enquanto não há SMS. */
function sendContactCodeNow(id, value) {
  if (value === get()[id]) throw refuse("mesmo-contato", id === "email" ? "Este já é o seu e-mail." : "Este já é o seu celular.", 422);
}
function confirmContactNow(id, value, code) {
  if (code !== DEMO_CODE) throw refuse("codigo-incorreto", "Código incorreto. Confira os números e tente de novo.", 400);
  keep({ [id]: value });
}
export const sendContactCode = link("sendContactCode", sendContactCodeNow);
export const confirmContact = link("confirmContact", confirmContactNow);

export const contestReview = link("contestReview", ({ id, role, date, stars, place }, motivo, texto) => keep({ notasContestadas: [{ id, motivo, texto, data: today(), situacao: "analise", resposta: "", role, date, stars, place }, ...get().notasContestadas] }));
export const withdrawReview = link("withdrawReview", (id) => keep({ notasContestadas: get().notasContestadas.filter((c) => c.id !== id) }));

export const orderShirt = link("orderShirt", (tamanho, modo, pix) => {
  const { values } = rulesNow(); needPart(values.SHIRT); const cost = shirtCost(values, modo);
  if (cost.total && !pix) throw refuse("falta-comprovante", "Anexe o comprovante do Pix para pedir a camiseta.", 422);
  keep({ camiseta: { tamanho, modo, estado: cost.total ? "pagamento" : "pedida", em: today(), ...(cost.total && { valor: cost.price, entrega: cost.delivery, total: cost.total }), prazo: [values.SHIRT_DAYS_FROM, values.SHIRT_DAYS_TO] } });
});
/** "Já tenho a camiseta": a foto vai para a equipe conferir. */
export const sendShirtPhoto = link("sendShirtPhoto", () => { needPart(rulesNow().values.SHIRT); keep({ camiseta: { tamanho: "", modo: "foto", estado: "analise", em: today() } }); });
export const cancelShirt = link("cancelShirt", () => keep({ camiseta: null }));

const mural = () => ({ reacoes: {}, dicas: [], ...get().mural });
export const sendTip = link("sendTip", (texto) => { needPart(rulesNow().values.COMMUNITY); const m = mural(); keep({ mural: { ...m, dicas: [{ id: `s${Date.now()}`, texto, data: today(), situacao: "analise" }, ...m.dicas] } }); });
export const withdrawTip = link("withdrawTip", (id) => { const m = mural(); keep({ mural: { ...m, dicas: m.dicas.filter((d) => d.id !== id) } }); });

/**
 * arquivo fica fora do navegador: documento não se guarda aqui.
 * Trocar a carteira aceita volta para análise: o que ela liberava fecha para reserva nova. O curso feito continua valendo.
 * antes: { em, liberadas } da que estava aceita. Se a nova não servir por erro de envio, o painel devolve por aqui.
 */
function sendWorkCardNow({ funcoes: asked }) {
  const last = get().carteira, old = last?.liberadas || [], funcoes = [...new Set([...old, ...asked])];
  keep({ carteira: { situacao: "analise", funcoes, aceitas: [], motivo: "", enviada: today(), ate: addWorkdays(today(), PROOF_DAYS), liberadas: [], ...(old.length && { antes: { em: (last.voltou && last.antes?.em) || last.enviada, liberadas: old } }) } });
  if (old.length) editData((s) => ({ worker: { ...s.worker, trainings: s.worker.trainings.filter((id) => !old.includes(id)) } }));
}
export const sendWorkCard = link("sendWorkCard", sendWorkCardNow);
/** Fez o curso de uma função que a carteira tinha liberado: passa a contar como curso. Com a API, é ela que troca. */
export function courseDone(id) { if (LIVE) return; const c = get().carteira; if (c?.liberadas.includes(id)) keep({ carteira: { ...c, liberadas: c.liberadas.filter((x) => x !== id) } }); }

/* Situações de exemplo, para Simular. */
/** "analise", "aceita", "recusada", "voltou" (recusada, e a de antes vale), "verificacao" (recusada, e a conta em verificação) ou "" para nunca enviada. */
export const workCardCase = (s) => (s.verificacao ? "verificacao" : s.carteira?.voltou ? "voltou" : s.carteira?.situacao || "");
const SAID = {
  recusada: "O PDF não mostra a função nem o período. Este motivo é um exemplo.",
  voltou: "Não deu para ler o arquivo. Envie de novo, com a imagem inteira e nítida.",
  verificacao: "Não conseguimos aceitar este documento. Fale com o suporte para saber o que fazer.",
};
export function demoWorkCard(kind) {
  const old = get().carteira, roles = old?.funcoes || ["padaria"], open = ["aceita", "voltou"].includes(kind) ? roles : [];
  const locked = kind === "verificacao", state = locked || kind === "voltou" ? "recusada" : kind;
  editData((s) => ({ worker: { ...s.worker, trainings: [...new Set([...s.worker.trainings.filter((id) => !old?.liberadas.includes(id)), ...open])] } }));
  keep({ verificacao: locked, carteira: kind ? { situacao: state, funcoes: roles, aceitas: kind === "aceita" ? open : [], liberadas: open, voltou: kind === "voltou", suporte: locked, motivo: SAID[kind] || "", enviada: today(), ate: addWorkdays(today(), PROOF_DAYS) } : null });
}
const NO = "Este motivo é um exemplo.";
export const demoNoShirt = (on) => keep({ camisetaEm: on ? "" : "2026-01-12", camiseta: null });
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
    { ...base, id: "exemplo-aceita", motivo: "A nota foi por engano", situacao: "aceita", resposta: "A loja confirmou o engano. A nota saiu da sua conta.", role: kept.role, date: addDays(kept.date, -40), stars: 2, place: kept.place },
    { ...base, id: kept.id, motivo: "O comentário não é verdade", situacao: "negada", resposta: "O registro da missão confirma o que a loja contou.", role: kept.role, date: kept.date, stars: kept.stars, place: kept.place },
    ...rest.filter((c) => c.id !== kept.id),
  ] });
}
