/**
 * Versão dos textos legais e o resumo do que mudou para cada área. Pasta igual nos dois lados: FRONT/lib/regras-texto e API/src/config/regras-texto.
 * Texto mudou? Suba VERSAO e reescreva MUDANCAS: quem já aceitou vê a folha de novo aceite. Regra trocada no painel sobe sozinha (versaoLegal, em ../frases.js).
 */
export const VERSAO = "0.3";
export const DATA = "29 de dezembro de 2026";
export const MUDANCAS = {
  autonomo: [["Localização durante a missão", "{localizacao_missao}"]],
  empresa: [["Localização de quem trabalha", "A política de privacidade explica como ela é usada durante a missão."]],
};
