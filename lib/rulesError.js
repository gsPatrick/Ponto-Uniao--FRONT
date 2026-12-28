/** O que impede de salvar as regras: as contas de lib/ruleList.js (que a API também lê, por isso não importa nada) e a chave Pix. */
import { payProblem } from "@/lib/admin/payTo";
import { checkRules } from "@/lib/ruleList";

export function rulesError(v, before) {
  const pay = payProblem(v.PAY_TO);
  return checkRules(v, before) ?? (pay ? { rule: "PAY_TO", text: pay } : undefined);
}
