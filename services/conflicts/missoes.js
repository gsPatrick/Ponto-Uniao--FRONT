const DONE = "As horas já foram confirmadas.";
const conflicts = {
  publish: ["regra-mudou", "O valor mudou. Confira o novo total e publique de novo."],
  saveModel: ["modelos-demais", "São até 100 modelos. Apague um para guardar outro.", 422],
  dropModel: ["nao-existe", "Não encontramos este modelo.", 404],
  editDetails: ["ja-comecou", "Esta missão já começou. Agora não dá para mudar.", 422],
  cancelMission: ["ja-comecou", "Já tem gente na loja para esta missão. Agora não dá para cancelar.", 422],
  downloadMissions: ["sem-permissao", "Você não tem permissão para isso.", 403],
  confirmHours: ["horas-confirmadas", DONE, 422],
  fillHours: ["situacao", "Os horários desta pessoa já foram registrados.", 422],
  proposeHours: ["horas-confirmadas", DONE, 422],
  settleIssue: ["situacao", "Este horário não espera mais a resposta da loja.", 422],
  storeDisagrees: ["situacao", "Você já enviou outro horário. Falta a pessoa responder.", 422],
  markAbsent: ["situacao", "Só dá para registrar falta de quem reservou e não entrou.", 422],
  undoAbsent: ["situacao", "Esta pessoa não tem falta para desfazer.", 422],
  letIn: ["situacao", "A entrada desta pessoa já foi resolvida.", 422],
  letOut: ["situacao", "Esta pessoa não está na loja.", 422],
  offerExtra: ["sem-disponibilidade", "A pessoa não tem disponibilidade neste horário.", 422],
  answerDenied: ["situacao", "Você já respondeu sobre esta entrada.", 422],
  ratePerson: ["ja-avaliou", "Você já avaliou esta pessoa.", 422],
  toggleFavorite: ["bloqueada", "Esta pessoa está bloqueada. Desbloqueie antes de favoritar.", 422],
  toggleBlock: ["nao-existe", "Não encontramos esta pessoa.", 404],
};
export default conflicts;
