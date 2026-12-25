"use client";
/** As regras de agora, prontas para os textos: valores, histórico e textos com {chaves} preenchidas. A fonte é services/rules.js. */
import * as rules from "@/lib/rules";
import { frases, preencher } from "@/lib/regras-texto/frases";
import { onRules, rulesHistory, rulesNow, useRules } from "@/services/rules";

export { onRules };
/** lib/rules troca de valor junto com a tela: na primeira pintura, igual à do servidor. */
export const valores = () => rules;
/** Só depois que as versões guardadas entraram em vigor. Antes disso a lista vem de uma leitura nova, com outro objeto. */
export const history = () => (rulesNow().values.PAUSE_DAYS === rules.PAUSE_DAYS ? rulesHistory() : []);
export const useLive = () => useRules().values;

/** company: só a parte da empresa conhece a taxa que ela paga. */
export function fill(texto, company = false) {
  const { COMPANY_FEE, ...rest } = valores();
  return preencher(texto, frases(company ? { ...rest, COMPANY_FEE } : rest));
}
/** O mesmo objeto de sempre, com cada parte preenchida na hora de ler. */
export const live = (doc) => Object.defineProperties({}, Object.fromEntries(Object.keys(doc).map((k) => [k, { enumerable: true, get: () => fill(doc[k]) }])));
