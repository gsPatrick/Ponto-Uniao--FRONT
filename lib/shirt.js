import { prazo } from "@/lib/regras-texto/escrever";
import { brl } from "@/lib/themes";

/** Quanto custa a camiseta. A de graça não cobra nem a entrega. A mesma conta da API, em camiseta-valor.service.js. */
export function shirtCost({ SHIRT_PRICE: price = 0, SHIRT_DELIVERY: fee = 0 }, way) {
  const delivery = price && way === "entrega" ? fee : 0;
  return { price, delivery, total: Math.round((price + delivery) * 100) / 100 };
}
/** Quanto custa e quando chega, em uma frase. A mesma em toda tela que manda pedir a camiseta. */
export function shirtTerms({ SHIRT_PRICE: price = 0, SHIRT_DELIVERY: fee = 0, SHIRT_DAYS_FROM: from, SHIRT_DAYS_TO: to }) {
  return `${price ? `Ela custa ${brl(price)}, por Pix${fee ? `, mais ${brl(fee)} para receber em casa` : ""}.` : "Ela é de graça."} Prazo: ${prazo(from, to)} depois ${price ? "do Pix confirmado" : "do pedido"}.`;
}
