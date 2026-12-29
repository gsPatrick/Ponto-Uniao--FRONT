/** Quanto custa a camiseta. A de graça não cobra nem a entrega. A mesma conta da API, em camiseta-valor.service.js. */
export function shirtCost({ SHIRT_PRICE: price = 0, SHIRT_DELIVERY: fee = 0 }, way) {
  const delivery = price && way === "entrega" ? fee : 0;
  return { price, delivery, total: Math.round((price + delivery) * 100) / 100 };
}
