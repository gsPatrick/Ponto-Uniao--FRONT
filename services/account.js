/**
 * Segurança e fim da conta. Cada função é uma chamada da API, com o mesmo formato
 * de resposta e de erro. Na demonstração, quem responde é este aparelho.
 */
import { BILLING } from "@/lib/rules";
import { getSnapshot, pauseOf } from "@/services/missions";
import { getTrouble, trouble } from "@/services/trouble";

const fail = (code, status, message, extra) => Object.assign(new Error(message), { code, status, ...extra });
/** save devolve false quando o aparelho não tem espaço. Aqui vira um erro que a tela mostra. */
export function mustSave(ok) { if (ok === false) throw fail("sem-espaco", undefined, "Este aparelho está sem espaço livre. Nada mudou."); }

/** Leitura: na demonstração, só o erro do sistema a impede. */
const reading = () => (getTrouble() === "servidor" ? trouble("") : null);

/** Aparelhos com a conta aberta: { id, aparelho, navegador, ultimoAcesso, atual }. O atual vem primeiro. */
export async function listSessions(store) {
  await reading();
  const ua = navigator.userAgent;
  const find = (list) => list.find(([k]) => ua.includes(k))?.[1] || "";
  const here = {
    id: "aqui", atual: true, ultimoAcesso: new Date().toISOString(),
    aparelho: find([["iPhone", "iPhone"], ["iPad", "iPad"], ["Android", "Android"], ["Mac", "Mac"], ["Windows", "Windows"], ["Linux", "Linux"]]),
    navegador: find([["Edg", "Edge"], ["OPR", "Opera"], ["SamsungBrowser", "Samsung Internet"], ["Firefox", "Firefox"], ["Chrome", "Chrome"], ["Safari", "Safari"]]),
  };
  const other = { id: "outro", atual: false, ultimoAcesso: new Date(Date.now() - 864e5).toISOString(), aparelho: "Celular de exemplo", navegador: "" };
  return store.get().outroAparelho ? [here, other] : [here];
}
export const endSession = (store) => mustSave(store.save({ outroAparelho: false }));
export const endOthers = endSession;
export const setTwoSteps = (store, on) => mustSave(store.save({ duasEtapas: on }));

const held = () => ({
  autonomo: [{ id: "missao", texto: "Você tem missão reservada ou em andamento. Termine ou cancele antes." }, { id: "receber", texto: "Você tem valor a receber. Espere o Pix cair ou antecipe em Ganhos." }],
  empresa: [{ id: "unico-responsavel", texto: "Você é a única pessoa responsável pela empresa. Torne outro gestor Responsável, ou encerre a empresa em Conta." }, ...(BILLING ? [{ id: "fatura", texto: "Há fatura em aberto." }] : []), { id: "saldo", texto: "A empresa ainda tem saldo. O suporte devolve o valor." }],
});
/** O que segura a saída, antes de pedir a senha: { pendencias: [{ id, texto }], inativada: { ate } | null }. */
export async function checkExit(area, store) {
  await reading();
  return exitOf(area, store);
}
function exitOf(area, store) {
  const pause = area === "autonomo" && pauseOf(getSnapshot());
  return { pendencias: store.get().impedida ? held()[area] : [], inativada: pause ? { ate: pause.until } : null };
}
/** Devolve null quando apagou, ou { situacao: "inativada", ate } quando a conta só parou até a suspensão terminar. */
export async function deleteAccount(area, store) {
  const { pendencias, inativada } = exitOf(area, store);
  if (pendencias.length) throw fail("conta-com-pendencia", 422, pendencias.map((p) => p.texto).join(" "), { pendencias });
  return inativada && { situacao: "inativada", ...inativada };
}
