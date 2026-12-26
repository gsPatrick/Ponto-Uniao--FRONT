"use client";
/** As regras e os contatos de agora, prontos para os textos: valores, histórico e textos com {chaves} preenchidas. As fontes são services/rules.js e services/config.js. */
import { ROLES } from "@/lib/missions";
import * as rules from "@/lib/rules";
import { frases, preencher } from "@/lib/regras-texto/frases";
import { configNow, onConfig, useConfig } from "@/services/config";
import { onRules, rulesHistory, rulesNow, useRules } from "@/services/rules";

export { onConfig, onRules };
/** lib/rules troca de valor junto com a tela: na primeira pintura, igual à do servidor. */
export const valores = () => rules;
/** Só depois que as versões guardadas entraram em vigor. Antes disso a lista vem de uma leitura nova, com outro objeto. */
export const history = () => (rulesNow().values.PAUSE_DAYS === rules.PAUSE_DAYS ? rulesHistory() : []);
/** Quem usa muda junto com as regras, os contatos e os dados da empresa. */
export const useLive = () => { useConfig(); return useRules().values; };

/** As funções que não seguem a geral em tudo, para a tela de Regras. A desligada fica de fora. */
export const exceptions = ({ ROLES }) => ROLES.filter((x) => !x.inactive && x.rules && Object.keys(x.rules).length).map((x) => ({ nome: x.name, regras: x.rules }));

/** company: só a parte da empresa conhece a taxa que ela paga. */
export function fill(texto, company = false) {
  const { COMPANY_FEE, FEE_FROM, ...rest } = valores(), r = { ...rest, ROLES };
  return preencher(texto, frases(company ? { ...r, COMPANY_FEE, FEE_FROM } : r, configNow()));
}
/** O texto que a equipe trocou no painel, ou o inicial. nome: a chave em config.textos. */
export const textoDe = (nome, inicial) => configNow().textos?.[nome] ?? inicial;
/** O mesmo objeto de sempre, com cada parte preenchida na hora de ler. nome: por onde a equipe troca. */
export const live = (doc, nome) => Object.defineProperties({}, Object.fromEntries(Object.keys(doc).map((k) => [k, { enumerable: true, get: () => fill(textoDe(nome, doc)[k]) }])));
