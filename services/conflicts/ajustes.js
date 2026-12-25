const LOST = "Não encontramos este pedido.";
const conflicts = {
  // Segurança
  endSession: ["nao-existe", "Este aparelho já saiu.", 404],
  endOthers: ["sem-sessao", "Entre na sua conta para continuar.", 401],
  setTwoSteps: ["senha-incorreta", "Senha incorreta.", 422],
  addKey: ["limite", "Você já tem 10 aparelhos. Remova um para continuar.", 422],
  removeKey: ["nao-existe", "Este aparelho já foi removido.", 404],
  listKeys: ["interno", "Algo deu errado do nosso lado. Tente de novo em instantes.", 500],
  testPush: ["sumiu", "Este aparelho saiu da lista. Desligue e ligue de novo.", 410],
  // Fim da conta
  deleteAccount: ["senha-incorreta", "Senha incorreta.", 422],
  leaveCompany: ["unico-responsavel", "É a única pessoa com este papel, então não dá para remover nem trocar. Antes, torne outro gestor Responsável.", 422],
  askReview: ["ja-pedida", "Você já pediu a revisão. Acompanhe pela conversa."],
  // Suporte
  openTicket: ["limite", "Você abriu muitos pedidos hoje. Continue em um deles ou tente amanhã.", 429],
  answerTicket: ["encerrado", "Este pedido foi encerrado. Se o problema voltou, é só reabrir.", 422],
  sendAttachment: ["fora-do-ar", "Não conseguimos guardar o arquivo agora. Tente de novo em instantes.", 502],
  closeTicket: ["nao-existe", LOST, 404],
  reopenTicket: ["nao-existe", LOST, 404],
  dropTicket: ["aberto", "Encerre o pedido antes de apagar.", 422],
  // Dados, documentos e termos
  copyData: ["limite", "Você já baixou a cópia há pouco. Tente de novo mais tarde.", 429],
  askData: ["limite", "Você abriu muitos pedidos hoje. Continue em um deles ou tente amanhã.", 429],
  dropAsk: ["nao-existe", LOST, 404],
  sendDocument: ["em-analise", "Este documento já está em análise."],
  replaceDocument: ["sem-arquivo", "O arquivo ainda não chegou. Envie de novo.", 422],
  acceptTerms: ["dado-invalido", "Os termos mudaram. Atualize a página e leia de novo.", 400],
};
export default conflicts;
