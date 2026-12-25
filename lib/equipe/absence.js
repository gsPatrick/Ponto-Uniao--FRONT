/** Desfazer uma falta: quanto a loja paga de novo pelo lugar. */
import { cents } from "@/lib/equipe/say";
import { withFee } from "@/lib/fee";

export const absenceCost = (m, p) => withFee(p.valor ?? cents(m.rate * m.hours), m.taxa);
