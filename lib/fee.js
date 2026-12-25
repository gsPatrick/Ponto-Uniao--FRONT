/** A taxa que a empresa paga por cima do valor da pessoa. A mesma conta da API, em centavos. Nunca use em tela do autônomo. */
import { COMPANY_FEE } from "@/lib/rules";

export const FEE_NAME = "Taxa do Ponto União";
const cents = (value) => Math.round(value * 100);
/**
 * value: quanto UMA pessoa recebe em UMA missão, em reais. Vezes os lugares, só depois: assim o que volta bate com o que saiu.
 * pct: a porcentagem guardada na missão (`m.taxa`); sem ela, a de agora. Valor negativo dá taxa do mesmo tamanho.
 */
export const feeOf = (value, pct = COMPANY_FEE) => (Math.sign(value) * Math.round((Math.abs(cents(value)) * Math.round(pct * 100)) / 10000)) / 100;
export const withFee = (value, pct) => (cents(value) + cents(feeOf(value, pct))) / 100;
