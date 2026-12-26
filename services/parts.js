/** Demonstração: a mesma recusa da API quando a parte está desligada. O que já foi pedido não passa por aqui. */
export function needPart(on) {
  if (!on) throw Object.assign(new Error("Esta parte está desligada no momento."), { code: "modulo-desligado", status: 422 });
}
