/**
 * Contato do suporte. É o único lugar com o número.
 * Quando o número de verdade existir, preencha `number` só com algarismos: 55, DDD e telefone.
 * Enquanto estiver vazio, nenhuma tela abre conversa: elas mostram o exemplo.
 */
export const WHATSAPP = { number: "", sample: "(00) 00000-0000" };
/** Endereço da conversa, ou vazio enquanto não há número. */
export const whatsLink = (text = "") => (WHATSAPP.number ? `https://wa.me/${WHATSAPP.number}${text ? `?text=${encodeURIComponent(text)}` : ""}` : "");
