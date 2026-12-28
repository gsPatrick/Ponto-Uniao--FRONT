/**
 * Segurança e fim da conta. Cada função é uma chamada da API, com o mesmo formato
 * de resposta e de erro. Na demonstração, quem responde é este aparelho. Com a API, o que muda algo está em services/live/acoes/comuns.js.
 */
import { api, LIVE } from "@/lib/api";
import { BILLING } from "@/lib/rules";
import { areaNow } from "@/services/live/base";
import { link } from "@/services/live/ligar";
import { getSnapshot, pauseOf } from "@/services/missions";
import { getTrouble, trouble } from "@/services/trouble";

const fail = (code, status, message, extra) => Object.assign(new Error(message), { code, status, ...extra });
/** save devolve false quando o aparelho não tem espaço. Aqui vira um erro que a tela mostra. */
export function mustSave(ok) { if (ok === false) throw fail("sem-espaco", undefined, "Este aparelho está sem espaço livre. Nada mudou."); }

/** Leitura: na demonstração, só o erro do sistema a impede. */
const reading = () => (getTrouble() === "servidor" ? trouble("") : null);

/** Aparelhos com a conta aberta: { id, aparelho, navegador, ultimoAcesso, atual }. O atual vem primeiro. */
export async function listSessions(store) {
  if (LIVE) {
    const { itens } = await api("GET", "/conta/sessoes", null, { area: areaNow() });
    if (!Array.isArray(itens)) throw fail("resposta-invalida", undefined, "Não deu certo. Tente de novo.");
    return itens.filter((s) => s?.id).map((s) => ({ ...s, aparelho: s.aparelho ?? "", navegador: s.navegador ?? "", atual: !!s.atual, ultimoAcesso: s.ultimoAcesso ?? s.desde ?? new Date().toISOString() })).sort((a, b) => b.atual - a.atual);
  }
  await reading();
  const ua = navigator.userAgent;
  const find = (list) => list.find(([k]) => ua.includes(k))?.[1] || "";
  const here = {
    id: "aqui", atual: true, ultimoAcesso: new Date().toISOString(),
    aparelho: find([["iPhone", "iPhone"], ["iPad", "iPad"], ["Android", "Android"], ["Mac", "Mac"], ["Windows", "Windows"], ["Linux", "Linux"]]),
    navegador: find([["Edg", "Edge"], ["OPR", "Opera"], ["SamsungBrowser", "Samsung Internet"], ["Firefox", "Firefox"], ["Chrome", "Chrome"], ["Safari", "Safari"]]),
  };
  return store.get().outroAparelho ? [here, ...samples()] : [here];
}
/** Os outros aparelhos da demonstração. Os que a pessoa desconecta saem até ela atualizar a página; sem nenhum, a escolha fica salva. */
const gone = new Set();
const samples = () => [["iphone", "iPhone", "Safari", 3], ["celular", "Celular Android", "Chrome", 26], ["pc", "Computador Windows", "Edge", 74]].filter(([id]) => !gone.has(id))
  .map(([id, aparelho, navegador, hours]) => ({ id, atual: false, aparelho, navegador, ultimoAcesso: new Date(Date.now() - hours * 36e5).toISOString() }));
function endNow(store, id) {
  if (id) gone.add(id);
  if (!id || !samples().length) { gone.clear(); mustSave(store.save({ outroAparelho: false })); }
}
export const endSession = link("endSession", endNow);
export const endOthers = link("endOthers", endNow);
export const setTwoSteps = link("setTwoSteps", (store, on) => mustSave(store.save({ duasEtapas: on })));

const held = () => ({
  autonomo: [{ id: "missao", texto: "Você tem missão reservada ou em andamento. Termine ou cancele antes." }, { id: "receber", texto: "Você tem valor a receber. Espere o Pix cair ou antecipe em Ganhos." }],
  empresa: [{ id: "unico-responsavel", texto: "Você é a única pessoa responsável pela empresa. Torne outro gestor Responsável, ou encerre a empresa em Conta." }, ...(BILLING ? [{ id: "fatura", texto: "Há fatura em aberto." }] : []), { id: "saldo", texto: "A empresa ainda tem saldo. O suporte devolve o valor." }],
});
/** O que segura a saída, antes de pedir a senha: { pendencias: [{ id, texto }], inativada: { ate } | null }. */
export async function checkExit(area, store) {
  if (LIVE) {
    const r = await api("GET", "/conta/excluir", null, { area });
    if (!Array.isArray(r?.pendencias)) throw fail("resposta-invalida", undefined, "Não deu certo. Tente de novo."); // sem saber o que segura, a tela não pode oferecer a exclusão
    return { pendencias: r.pendencias.filter((p) => p?.id && p.texto), inativada: r.inativada ? { ate: r.inativada.ate ?? "" } : null };
  }
  await reading();
  return exitOf(area, store);
}
function exitOf(area, store) {
  const pause = area === "autonomo" && pauseOf(getSnapshot());
  return { pendencias: store.get().impedida ? held()[area] : [], inativada: pause ? { ate: pause.until } : null };
}
async function deleteNow(area, store) {
  const { pendencias, inativada } = exitOf(area, store);
  if (pendencias.length) throw fail("conta-com-pendencia", 422, pendencias.map((p) => p.texto).join(" "), { pendencias });
  return inativada && { situacao: "inativada", ...inativada };
}
/** Devolve null quando apagou, ou { situacao: "inativada", ate } quando a conta só parou até a suspensão terminar. */
export const deleteAccount = link("deleteAccount", deleteNow);
