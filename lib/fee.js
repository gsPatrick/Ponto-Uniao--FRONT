/** A taxa que a empresa paga por cima do valor da pessoa. A mesma conta da API, em centavos. Nunca use em tela do autônomo. */
import { COMPANY_FEE } from "@/lib/rules";
import { configNow } from "@/services/config";

/** O nome da taxa, que a equipe troca no painel. Em componente, use hooks/useFeeName: a tela muda junto. */
export const feeName = () => configNow().empresa.nomeDaTaxa;
const cents = (value) => Math.round(value * 100);
/**
 * value: quanto UMA pessoa recebe em UMA missão, em reais. Vezes os lugares, só depois: assim o que volta bate com o que saiu.
 * pct: a porcentagem guardada na missão (`m.taxa`); sem ela, a de agora. Valor negativo dá taxa do mesmo tamanho.
 */
/** Alguma missão nova pode ter taxa? Conta também a taxa própria de cada função. */
export const hasFee = (values) => values.COMPANY_FEE > 0 || (values.ROLES || []).some((r) => r.rules?.COMPANY_FEE > 0);
export const feeOf = (value, pct = COMPANY_FEE) => (Math.sign(value) * Math.round((Math.abs(cents(value)) * Math.round(pct * 100)) / 10000)) / 100;
export const withFee = (value, pct) => (cents(value) + cents(feeOf(value, pct))) / 100;
