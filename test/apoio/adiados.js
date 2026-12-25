/**
 * Defeito conhecido que ficou para depois, por decisão de quem manda no projeto. O teste roda inteiro: só este defeito, nesta área,
 * deixa de reprovar, e o resumo mostra cada um com o motivo. Corrigiu? Tire a linha daqui.
 */
export const ADIADOS = [
  { area: "/equipe", regra: "color-contrast", motivo: "etiquetas do menu com contraste 3,13 contra 4,5. A tela do painel está parada até o back-end terminar (dono, 25/12/2026)" },
];
export const adiadoEm = (tela, regra) => ADIADOS.find((a) => tela.startsWith(a.area) && a.regra === regra);
