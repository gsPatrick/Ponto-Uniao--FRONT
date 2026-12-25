import { CANCEL_UNTIL, CONFIRM_FROM, CONFIRM_UNTIL, EXTRA_MAX, PAUSE_DAYS, TOLERANCE } from "@/lib/rules";

const MINUTES = Math.round(TOLERANCE * 60);
/** [[texto]] marca o que ainda precisa ser preenchido ou decidido. */
const termos = {
  title: "Termos de uso",
  lead: "As regras para usar o Ponto União, para quem trabalha e para quem contrata.",
  summary: [
    "O Ponto União liga lojas a pessoas que trabalham por conta própria.",
    "Função, horário, local e valor aparecem antes de você reservar.",
    "O valor é pago pelo tempo trabalhado, do check-in ao check-out.",
    `Quem reservou confirma a presença até ${CONFIRM_UNTIL} horas antes. Sem confirmação, perde o lugar.`,
    `Você pode cancelar uma reserva até ${CANCEL_UNTIL} horas antes do início.`,
    "Você pode encerrar a sua conta quando quiser.",
  ],
  sections: [
    { id: "quem-somos", title: "Quem somos", body: [
      "Estes termos valem entre você e [[razão social]], CNPJ [[número]], com sede em [[endereço completo]], responsável pelo Ponto União.",
      "O Ponto União é uma plataforma. Nela, empresas publicam missões, que são trabalhos com função, data, horário, local e valor definidos. Profissionais que trabalham por conta própria escolhem quais querem fazer.",
      "Ao criar uma conta, você confirma que leu e aceita estes termos.",
    ] },
    { id: "conta", title: "Sua conta", body: [
      "Para usar o Ponto União, você precisa:",
      ["ter 18 anos ou mais;", "informar dados verdadeiros e manter tudo atualizado;", "enviar os documentos pedidos para confirmar quem você é, também depois da aprovação, se faltar algum;", "usar a conta só você, sem emprestar nem vender o acesso."],
      "Quem cadastra uma empresa declara que pode agir em nome dela e responde pelos gestores que convidar. Cada gestor só faz o que o papel dele permite.",
      "Avise pelo canal de suporte se perceber que outra pessoa usou a sua conta.",
    ] },
    { id: "missoes", title: "Missões e reservas", body: [
      "A empresa define a função, a data, o horário, o endereço, o número de vagas e o valor. Tudo isso aparece antes da reserva, com os adicionais e os benefícios que a empresa oferecer.",
      "Quem trabalha escolhe livremente quais missões reservar. Não reservar uma missão não gera punição.",
      "A reserva é um compromisso entre a empresa e a pessoa para aquela missão. Ela não garante novas missões depois.",
      "Algumas missões pedem treinamento, nota mínima ou uma conquista. O requisito aparece na missão e precisa ter relação com o trabalho.",
      "A pessoa pode deixar de ver as missões de uma empresa, e a empresa pode deixar de receber uma pessoa. O bloqueio não pode ser usado para discriminar ninguém. O que já foi reservado continua valendo. Limites do bloqueio: [[revisar com advogado]].",
    ] },
    { id: "autonomo", title: "Quem trabalha", body: [
      "Quem reserva missões trabalha por conta própria, por sua conta e risco. A pessoa decide quando, onde e para quem trabalhar, e pode usar outras plataformas ou ter outros trabalhos.",
      "Ao reservar, você se compromete a:",
      ["chegar no horário e fazer o que está descrito na missão;", "seguir as regras de segurança do local;", "tratar todos com respeito;", "cuidar do seu deslocamento, dos seus impostos e da sua contribuição ao INSS."],
      "Trabalhar por conta e risco não tira da empresa o dever de oferecer um lugar seguro, nem retira direitos que a lei garante. Estes termos descrevem o combinado, mas não decidem sozinhos se existe ou não vínculo de emprego: [[texto do advogado]].",
      "A página Trabalho por conta própria explica estes cuidados com mais detalhes e faz parte destes termos.",
    ] },
    { id: "empresa", title: "Empresas", body: [
      "Ao publicar uma missão, a empresa se compromete a:",
      ["descrever a função, o local e os riscos de forma correta;", "oferecer um lugar seguro e os equipamentos de proteção que a atividade exigir;", "pedir só o que está descrito na missão;", "confirmar as horas de forma honesta e no prazo;", "não discriminar ninguém na escolha, na avaliação ou no tratamento;", "pagar as faturas em dia."],
      "Quem define as condições dos equipamentos de proteção: [[decidir com advogado]].",
      "A empresa usa o nome, a foto, as avaliações e os horários de quem reservou só para cuidar da missão.",
    ] },
    { id: "presenca", title: "Presença, check-in e horas", body: [
      `Quem reservou confirma a presença entre ${CONFIRM_FROM} e ${CONFIRM_UNTIL} horas antes do início. Sem a confirmação, o lugar volta para a lista. Isso não conta como falta. Quem reserva a menos de ${CONFIRM_FROM} horas do início já fica com a presença confirmada.`,
      "Ao chegar, a pessoa lê o QR Code da loja ou digita o código para registrar a entrada. Ao terminar, registra a saída. Se o código falhar, a loja pode liberar.",
      "Conta o tempo entre a entrada e a saída, dentro do horário combinado. Chegar antes ou sair depois não aumenta o valor, a não ser que haja hora extra aceita.",
      `Uma diferença de até ${MINUTES} minutos não muda o valor: [[confirmar a tolerância]].`,
      `A empresa pode pedir hora extra, de no máximo ${EXTRA_MAX} horas. Ela só vale se a pessoa aceitar: [[confirmar o limite]].`,
      "Se a loja não deixar entrar quem chegou no horário, a pessoa avisa pelo aplicativo e a loja responde. O caso pode ir para revisão e, até lá, não conta como falta.",
      "A empresa confirma as horas em até [[prazo]]. Se houver diferença entre o registro e a confirmação, a missão fica em análise e os dois lados podem explicar o que aconteceu.",
    ] },
    { id: "cancelamento", title: "Cancelamento e falta", body: [
      `Quem reservou pode cancelar até ${CANCEL_UNTIL} horas antes do início. O lugar volta a ficar livre para outra pessoa.`,
      `Quem falta sem cancelar fica um tempo sem reservar. O tempo aumenta com as faltas dos últimos 30 dias: ${PAUSE_DAYS.slice(0, -1).join(", ")} e ${PAUSE_DAYS.at(-1)} dias. [[confirmar os prazos]]`,
      "Durante a suspensão, as reservas já feitas e os valores a receber continuam valendo.",
      "Se houve um motivo sério, como doença ou acidente, envie uma justificativa pelo aplicativo. A equipe analisa e pode retirar a suspensão.",
      "Quando a empresa cancela uma missão já reservada, vale esta regra: [[prazo e compensação]].",
    ] },
    { id: "pagamento", title: "Pagamento", body: [
      "Quem trabalha recebe pelo tempo trabalhado e confirmado, em repasse semanal, por Pix, em conta no próprio nome. Dia do repasse: [[dia da semana]].",
      "A empresa paga de uma destas formas:",
      ["por fatura, depois das missões, com o relatório de cada uma;", "com saldo por unidade, colocado antes. O valor é reservado ao publicar, e o que não for usado volta para o saldo."],
      "Formas de pagamento disponíveis: [[fatura, saldo ou as duas]]. Vencimento da fatura: [[prazo]]. Multa e juros por atraso: [[percentuais]]. Devolução do saldo em dinheiro: [[regra]].",
      "Com fatura vencida, a empresa pode ficar sem publicar novas missões até pagar. Prazo até o bloqueio: [[prazo]]. As missões já publicadas continuam valendo, e o atraso da empresa não muda o repasse de quem trabalhou: [[confirmar]].",
      "Um valor pode ficar retido enquanto se confere uma suspeita de fraude. A pessoa vê o motivo e pode contestar. Prazo da análise: [[prazo]].",
      "O Ponto União cobra pelo uso da plataforma: [[percentual e quem paga]]. O valor que aparece na missão para quem trabalha é o valor que a pessoa recebe, antes dos impostos dela.",
      "Antecipar um repasse, se disponível, pode ter um custo. Ele aparece antes de você confirmar.",
    ] },
    { id: "avaliacoes", title: "Avaliações", body: [
      "Ao fim da missão, a empresa e a pessoa podem avaliar uma à outra. Outras empresas veem as avaliações de quem reserva com elas. A avaliação precisa ser verdadeira e tratar só da missão.",
      "Você pode pedir a revisão de uma avaliação que considerar injusta ou ofensiva.",
    ] },
    { id: "seguro", title: "Seguro de acidentes", body: [
      "Haverá seguro, com qual seguradora, cobertura e período: [[a definir]]. Enquanto isso não estiver definido, não conte com um seguro do Ponto União.",
      "Em um acidente, procure atendimento primeiro. Depois, avise a loja e o suporte.",
    ] },
    { id: "proibido", title: "O que não é permitido", body: [
      ["Usar documentos ou dados de outra pessoa;", "registrar presença sem estar no local;", "publicar missões falsas, ilegais ou que ofereçam risco não informado;", "assediar, ameaçar ou discriminar;", "tentar invadir, copiar ou atrapalhar o funcionamento da plataforma."],
    ] },
    { id: "encerramento", title: "Suspensão e encerramento", body: [
      "Você pode encerrar a sua conta quando quiser, pelo perfil ou pelo suporte.",
      "O Ponto União pode suspender, desativar ou encerrar uma conta que descumpra estes termos. Você recebe o motivo e pode contestar em até [[prazo]]. Em caso de risco à segurança de alguém, a suspensão pode ser imediata.",
      "Com a conta desativada, você ainda recebe o que ganhou ou paga o que deve, baixa os seus dados e pode pedir que uma pessoa reveja a decisão.",
      "Encerrar a conta não cancela valores que você já tem a receber ou a pagar.",
    ] },
    { id: "responsabilidade", title: "Responsabilidades", body: [
      "O Ponto União cuida do funcionamento da plataforma, da segurança dos dados e dos repasses descritos aqui.",
      "A empresa responde pelo local, pela descrição da missão e pela conduta da sua equipe. Quem trabalha responde pelo que faz durante a missão.",
      "Nada nestes termos retira direitos que a lei garante a você.",
    ] },
    { id: "mudancas", title: "Mudanças e contato", body: [
      "Se estes termos mudarem, avisamos com pelo menos [[número]] dias de antecedência. Se a mudança for importante, pedimos um novo aceite, com um resumo do que mudou. Sem ele, a área fica fechada até a resposta. Os repasses e as faturas que já existem continuam valendo: [[confirmar com advogado]].",
      "Dúvidas e reclamações: [[e-mail e telefone de suporte]].",
      "Valem as leis do Brasil. Foro: [[definir com advogado]], sem prejuízo do direito de usar o foro da sua cidade quando a lei permitir.",
    ] },
  ],
};
export default termos;
