/**
 * Versão dos textos legais e o resumo do que mudou para cada área. Pasta igual nos dois lados: FRONT/lib/regras-texto e API/src/config/regras-texto.
 * Texto mudou? Suba VERSAO e reescreva MUDANCAS: quem já aceitou vê a folha de novo aceite. Regra trocada no painel sobe sozinha (versaoLegal, em ../frases.js).
 */
export const VERSAO = "0.2";
export const DATA = "25 de dezembro de 2026";
export const MUDANCAS = {
  autonomo: [
    ["Confirmar a presença ficou mais importante", "Confirme {confirmar_entre} antes. {sem_confirmar} Não conta como falta."],
    ["Falta suspende na hora", "O tempo depende das faltas {faltas_janela}: {faltas}. As outras reservas são liberadas."],
    ["Reservas mais perto da data", "Você vê e reserva missões de hoje até {reservar_dias} à frente. {seguidas}"],
    ["Repasse e antecipação", "O Pix cai {repasse}. {antecipar}"],
    ["Carteira de trabalho digital", "Se quiser, envie para comprovar experiência. Só a nossa equipe vê."],
    ["Onde ficam os seus arquivos", "Na Cloudflare, cifrados por nós antes de sair daqui. Podem ficar fora do Brasil."],
    ["Regra nova não muda o que já foi feito", "Uma reserva segue a regra do dia em que você reservou."],
  ],
  empresa: [
    ["Como a empresa paga", "{pagar} O valor é separado ao publicar, e o que não for usado volta."],
    ["Taxa por missão", "Ela entra por cima do valor das pessoas. {taxa}"],
    ["Quando a missão abre", "As reservas começam {reservar_dias} antes. {seguidas}"],
    ["Quem não confirma perde o lugar", "A confirmação fecha {confirmar_ate} antes, e a missão volta para a lista."],
    ["Onde ficam os arquivos", "Na Cloudflare, cifrados por nós antes de sair daqui. Podem ficar fora do Brasil."],
    ["Falta não é cobrada", "O valor e a taxa voltam para o saldo."],
    ["Regra nova não muda o que já foi feito", "Uma missão segue a regra do dia em que foi publicada."],
  ],
};
