/**
 * Defeito conhecido que ficou para depois, por decisão de quem manda no projeto. O teste roda inteiro: só este defeito, nesta área,
 * deixa de reprovar, e o resumo mostra cada um com o motivo. Corrigiu? Tire a linha daqui.
 */
export const ADIADOS = [];
export const adiadoEm = (tela, regra) => ADIADOS.find((a) => tela.startsWith(a.area) && a.regra === regra);
