export const THEMES = [
  {
    id: "encontro",
    name: "Encontro",
    line: "O principal. Claro, confiável e próximo.",
    why: "Azul-escuro passa segurança. O laranja aparece só onde há ação.",
    motion: "Mola macia: passa um pouco do lugar e volta.",
  },
  {
    id: "tarde",
    name: "Fim de tarde",
    line: "O modo escuro. Quente e calmo.",
    why: "Descansa a vista à noite e de madrugada, quando muita missão é aceita.",
    motion: "Mola fluida: desliza e assenta, quase sem balanço.",
  },
];

export const brl = (n) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
/** Quantas letras o valor tem: a tela diminui a letra dos muito altos, em vez de quebrar ou passar do cartão. */
export const fit = (value) => ({ "--n": brl(value).length });
