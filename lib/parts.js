/**
 * As partes que a equipe liga e desliga no painel. Uma só lista para o autônomo e para a empresa.
 * Desligar tira do menu, dos atalhos, da busca e das Regras. O que já começou termina, e o que já foi feito continua na tela.
 *
 *   na tela      const { values } = useRules();  partOn("cursos", values)
 *   em listas    onlyOn(itens, values)   // tira o item com `part` desligada; sem `part`, fica
 */
import * as rules from "@/lib/rules";

export const PARTS = {
  vida: "LIFE", comunidade: "COMMUNITY", camiseta: "SHIRT", seguro: "INSURANCE",
  cursos: "COURSES", turmas: "CLASSES", antecipacao: "ADVANCE", fatura: "BILLING",
};
export const partOn = (id, values = rules) => !!values[PARTS[id]];
export const onlyOn = (list, values = rules) => list.filter((x) => !x.part || partOn(x.part, values));
