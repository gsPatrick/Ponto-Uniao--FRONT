const CANCELED = ["cancelada", "A loja cancelou esta missão. Não conta como falta.", 422];
const conflicts = {
  reserve: ["lotada", "O último lugar acabou de ser ocupado."],
  cancelReservation: ["prazo", "O prazo para cancelar por aqui já passou. Se algo aconteceu, avise a loja.", 422],
  confirmPresence: ["perdeu-lugar", "Faltou confirmar a presença no prazo, e o lugar foi liberado. Suas reservas ficaram suspensas, mas não conta como falta.", 422],
  checkCode: CANCELED,
  checkIn: ["ja-terminou", "Esta missão já terminou. Informe seus horários para receber.", 422],
  checkInManual: CANCELED,
  checkOut: ["situacao", "Agora não dá para fazer o check-out.", 422],
  reportHours: ["situacao", "Seus horários já foram enviados.", 422],
  acceptOffer: ["situacao", "Não há proposta da loja para responder.", 422],
  askReview: ["situacao", "O caso já está em revisão.", 422],
  warnLate: ["ja-terminou", "Esta missão já terminou.", 422],
  reportDenied: ["situacao", "Agora não dá para registrar isso. Se precisar, relate um problema.", 422],
  answerExtra: ["situacao", "Esta missão já foi encerrada.", 422],
  rateStore: ["ja-avaliada", "Você já avaliou esta loja nesta missão.", 422],
  finishTraining: ["nao-existe", "Este curso não existe.", 404],
  justify: ["sem-suspensao", "Suas reservas já estão liberadas.", 422],
  askNotice: ["nao-existe", "Não encontramos esta missão.", 404],
  hideStore: ["nao-existe", "Não encontramos esta loja.", 404],
  claimInsurance: ["nao-existe", "Não encontramos esta missão entre as suas.", 404],
  dropInsurance: ["nao-existe", "Não encontramos este pedido.", 404],
};
export default conflicts;
