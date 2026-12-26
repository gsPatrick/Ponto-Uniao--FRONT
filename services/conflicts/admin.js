/** O que a API responde quando outra pessoa da equipe chegou antes, ou a chave mudou. */
const conflicts = {
  payPix: ["situacao", "Outra pessoa da equipe já marcou este Pix.", 422],
  returnedPix: ["ainda-nao-pago", "Este Pix ainda não foi marcado como feito."],
  resendPix: ["situacao", "Este Pix já voltou para a fila.", 422],
  releasePix: ["conferir-chave", "A chave Pix mudou. Confira de novo."],
  assumePix: ["senha-incorreta", "Senha incorreta.", 422],
  showKey: ["situacao", "A chave inteira só aparece enquanto o Pix não foi feito.", 422],
  replyRequest: ["encerrado", "Este pedido foi encerrado.", 422], closeRequest: ["encerrado", "Este pedido já foi encerrado.", 422], decideReview: ["ja-decidido", "Outra pessoa da equipe já decidiu."],
  decideNote: ["ja-decidido", "Outra pessoa da equipe já decidiu."],
  moveShirts: ["etapa", "Outra pessoa da equipe já mudou esta camiseta.", 422], refuseShirt: ["etapa", "Este pedido de camiseta já mudou.", 422], decideTip: ["ja-decidido", "Outra pessoa da equipe já leu esta dica."], decidePost: ["ja-decidido", "Outra pessoa da equipe já decidiu."],
  decideHours: ["ja-decidido", "Outra pessoa da equipe já decidiu este caso.", 422],
  decideDenied: ["ja-decidido", "Outra pessoa da equipe já decidiu este caso.", 422],
  decideExcuse: ["ja-decidido", "Outra pessoa da equipe já decidiu este caso.", 422],
  undoAbsence: ["situacao", "Esta falta já foi desfeita.", 422],
  saveClass: ["turma-cancelada", "Esta turma foi cancelada.", 422],
  cancelClass: ["turma-cancelada", "Esta turma já foi cancelada.", 422],
  markClass: ["nao-existe", "Alguém desta lista não está mais na turma. Atualize a página.", 404],
};
export default conflicts;
