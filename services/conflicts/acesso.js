/** O que a API responde no acesso, no cadastro e no convite quando a situação mudou. */
const VENCIDO = ["codigo-venceu", "Este código não vale mais. Peça outro.", 410];
const FECHADO = ["cadastro-fechado", "Seu cadastro está em análise. Espere a resposta para mudar algo.", 422];
const conflicts = {
  login: ["conta-suspensa", "Sua conta foi inativada a seu pedido e está em análise. Fale com o suporte.", 403],
  register: ["email-ocupado", "Este e-mail já tem conta. Entre ou recupere a senha.", 409],
  sendCode: ["limite", "Muitos códigos pedidos. Espere um pouco.", 429],
  verifyCode: VENCIDO,
  resetPassword: ["permissao-venceu", "O tempo acabou. Peça um código novo.", 410],
  acceptInvite: ["convite-cancelado", "Este convite não vale mais.", 410],
  signupSave: FECHADO,
  signupFile: FECHADO,
  signupSend: FECHADO,
  signupReview: ["cadastro-fechado", "Seu cadastro não está recusado. Atualize para ver como ficou.", 422],
  signupEnter: ["cadastro-pendente", "Seu cadastro ainda não foi aprovado.", 422],
};
export default conflicts;
