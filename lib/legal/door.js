/**
 * O aceite dos termos na porta, antes de entrar ou criar conta. Fica neste aparelho, com a versão.
 * Ainda não há conta: o registro com data nasce no cadastro ou, para quem já tem conta, logo depois de entrar (Terms.js).
 */
import { LEGAL_VERSION } from "./meta";

const KEY = "ponto.termos", NOW = "ponto.termos.agora";
const read = (store, key) => { try { return store.getItem(key) || ""; } catch { return ""; } };
let here = ""; // aparelho que não guarda nada: vale enquanto a página estiver aberta
export const acceptedHere = () => here === LEGAL_VERSION || read(localStorage, KEY) === LEGAL_VERSION;
export function acceptHere() {
  here = LEGAL_VERSION;
  try { localStorage.setItem(KEY, here); sessionStorage.setItem(NOW, here); } catch {}
}
/** A versão que a pessoa acabou de ler e aceitar nesta visita. Serve para uma conta só. */
export const justAccepted = () => read(sessionStorage, NOW);
export const forgetJust = () => { try { sessionStorage.removeItem(NOW); } catch {} };
