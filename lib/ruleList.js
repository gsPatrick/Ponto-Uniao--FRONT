/**
 * O que é cada regra que o painel troca: nome, explicação, unidade, limites e quando a troca vale. As mesmas da API (features/regras/regras.constants.js).
 *   api      nome na API                  per    a tela mostra em minutos o que é guardado em horas: mostre valor * per
 *   off      este valor desliga a regra    ask    [EX] falta o cliente ou o advogado confirmar
 */
export const GROUPS = [["dinheiro", "Dinheiro"], ["reserva", "Reserva e presença"], ["faltas", "Faltas e suspensão"], ["horas", "Horas trabalhadas"], ["publicar", "Publicar missões"], ["perfil", "Perfil e cursos"], ["contas", "Contas e convites"], ["reputacao", "Pontuação e conquistas"], ["prazos", "Prazos da equipe"], ["seguro", "Seguro"], ["modulos", "Partes do aplicativo"], ["gateway", "Dinheiro automático"]];
const WHEN = {
  missao: "Vale para as missões publicadas depois da troca. As já publicadas continuam como estavam.", reserva: "Vale para as reservas feitas depois da troca. As já feitas continuam como estavam.",
  agora: "Vale na próxima ação de cada pessoa. O que já foi feito não muda.", ganho: "Vale para as horas confirmadas depois da troca. As já confirmadas mantêm a data prevista.",
  antecipacao: "Vale para as antecipações pedidas depois da troca.", recarga: "Vale para as recargas pedidas depois da troca.", fatura: "Vale para as faturas fechadas depois da troca.",
  convite: "Vale para os convites enviados depois da troca. Os já enviados vencem no mesmo dia de antes.",
  turma: "Vale para as turmas criadas depois da troca. As já criadas ficam com os lugares que têm.",
  inscricao: "Vale para as inscrições feitas depois da troca. As já feitas continuam como estavam.",
  alerta: "Vale para as suspeitas marcadas depois da troca. As já marcadas continuam como estavam.",
  pontuacao: "Vale na hora para todos, ou só nas missões novas: é a escolha em Troca dos pesos vale para.",
  cobranca: "Vale para as cobranças geradas depois da troca. As já geradas continuam como estavam.",
  aceite: "Vale para as trocas de empresa feitas depois. As já feitas continuam como estavam.",
  exclusao: "Vale para as contas excluídas depois da troca. As já excluídas seguem o prazo do dia da exclusão.",
  arquivo: "Vale para os arquivos enviados depois da troca. Os já enviados continuam como estão.",
  encerramento: "Vale para as empresas encerradas depois da troca. As já encerradas seguem o prazo do dia do encerramento.",
  modo: "Vale para o dinheiro que entrar depois da troca. O que já entrou termina no modo em que entrou.",
  credencial: "Vale para as credenciais trocadas depois. As já trocadas seguem o prazo do dia da troca.",
  prazo: "Vale para o que chegar depois da troca. O que já espera segue o prazo do dia em que chegou.",
  sessao: "Vale na hora, também para quem já está dentro.",
  camiseta: "Vale para os pedidos feitos depois da troca. Os já feitos continuam com o valor e o prazo que tinham.",
  modulo: "Vale na hora para o que é novo. O que já começou termina.",
};
const T = ["autonomo", "empresa"], A = ["autonomo"], E = ["empresa"], ASK = { ask: true };
const r = (id, api, group, name, text, unit, scope, seen, limits) => ({ id, api, group, name, text, unit, scope, when: WHEN[scope], seen, ...limits });
const int = (min, max, more) => ({ min, max, step: 1, ...more });
export const RULE_LIST = [
  r("COMPANY_FEE", "TAXA_MISSAO_PCT", "dinheiro", "Taxa da empresa", "Porcentagem que a empresa paga por cima do valor da pessoa.", "%", "missao", E, { min: 0, max: 50, step: 0.01 }),
  r("PAYOUT_DAY", "REPASSE_DIA_SEMANA", "dinheiro", "Dia do repasse", "Dia da semana em que a equipe faz o Pix dos autônomos.", "dia", "ganho", A, int(0, 6, { ...ASK, options: [[0, "Domingo"], [1, "Segunda"], [2, "Terça"], [3, "Quarta"], [4, "Quinta"], [5, "Sexta"], [6, "Sábado"]] })),
  r("PAYOUT_HOLIDAY", "REPASSE_FERIADO", "dinheiro", "Pix em feriado", "Quando o dia do repasse cai em feriado nacional: no próximo dia útil, no dia útil anterior ou no mesmo dia.", "", "ganho", A, { options: [["depois", "Próximo dia útil"], ["antes", "Dia útil anterior"], ["manter", "No mesmo dia"]], ...ASK }),
  r("ADVANCE_FEE", "TAXA_ANTECIPACAO_PCT", "dinheiro", "Taxa da antecipação", "Descontada de quem pede para receber antes do repasse.", "%", "antecipacao", A, { min: 0, max: 20, step: 0.01, ...ASK }),
  r("ADVANCE_DAYS", "ANTECIPACAO_DIAS_UTEIS", "dinheiro", "Prazo da antecipação", "Em quantos dias úteis o Pix antecipado sai. 0 é no mesmo dia, ou no próximo dia útil.", "dias úteis", "antecipacao", A, int(0, 10, ASK)),
  r("ADVANCE_UNTIL", "ANTECIPACAO_ATE_H", "dinheiro", "Hora-limite da antecipação", "Até que hora do dia prometido o Pix antecipado sai.", "h", "antecipacao", A, int(1, 23, ASK)),
  r("TOPUP_MIN", "RECARGA_MIN", "dinheiro", "Recarga mínima", "O menor valor que a empresa pode pedir de saldo.", "R$", "recarga", E, int(1, 10000, ASK)),
  r("TOPUP_MAX", "RECARGA_MAX", "dinheiro", "Recarga máxima", "O maior valor que a empresa pode pedir de saldo de uma vez.", "R$", "recarga", E, int(100, 10000000, ASK)),
  r("TOPUP_DAYS", "RECARGA_DIAS", "dinheiro", "Validade da recarga", "Quanto tempo a empresa tem para pagar uma recarga pedida.", "dias", "recarga", E, int(1, 30, ASK)),
  r("LOW_BALANCE", "SALDO_BAIXO", "dinheiro", "Aviso de saldo baixo", "Abaixo deste valor, a unidade recebe um aviso por recarga.", "R$", "agora", E, int(0, 1000000, ASK)),
  r("BILLING", "FATURA_LIGADA", "dinheiro", "Fatura mensal", "Desligada, toda empresa paga antes, com saldo. Ligada, volta a valer a forma de pagar de cada empresa.", "", "missao", E, { options: [[false, "Desligada"], [true, "Ligada"]] }),
  r("DUE_DAY", "FATURA_VENCE_DIA", "dinheiro", "Vencimento da fatura", "Dia do mês seguinte em que a fatura vence.", "dia do mês", "fatura", E, int(1, 28, ASK)),
  r("BLOCK_DAYS", "FATURA_BLOQUEIA_DIAS", "dinheiro", "Bloqueio por atraso", "Dias de atraso da fatura até a empresa deixar de publicar.", "dias", "fatura", E, int(0, 90, ASK)),
  r("ROW_MAX", "SEGUIDAS_MAX", "reserva", "Missões seguidas", "Quantas missões seguidas a mesma pessoa pode ter no mesmo lugar. 0 desliga o limite.", "missões", "agora", T, int(0, 30, { off: 0 })),
  r("ROW_SCOPE", "SEGUIDAS_ESCOPO", "reserva", "Onde contam as seguidas", "Conta as missões da mesma unidade ou de todas as unidades da empresa.", "", "agora", T, { options: [["unidade", "Mesma unidade"], ["empresa", "Empresa inteira"]], ...ASK }),
  r("ROW_REST", "SEGUIDAS_PAUSA_DIAS", "reserva", "Pausa depois das seguidas", "Dias inteiros sem missão ali para a conta recomeçar.", "dias", "agora", T, int(1, 30, ASK)),
  r("BOOK_AHEAD", "RESERVA_DIAS", "reserva", "Janela de reserva", "Quantos dias antes a missão abre para reservar.", "dias", "missao", T, int(1, 90)),
  r("CONFIRM_FROM", "CONFIRMA_DE_H", "reserva", "Confirmação abre", "Quantas horas antes do início a pessoa já pode confirmar a presença.", "h", "reserva", T, int(2, 72)),
  r("CONFIRM_UNTIL", "CONFIRMA_ATE_H", "reserva", "Confirmação fecha", "Quantas horas antes do início acaba o prazo. Sem confirmar, a pessoa perde o lugar.", "h", "reserva", T, int(1, 48)),
  r("CANCEL_UNTIL", "CANCELA_ATE_H", "reserva", "Cancelar sem falta", "Até quantas horas antes do início a pessoa pode cancelar.", "h", "reserva", T, int(0, 72)),
  r("PAUSE_DAYS", "SUSPENSAO_DIAS", "faltas", "Suspensão por falta", "Dias de suspensão na primeira falta, na segunda e assim por diante. O último valor se repete.", "dias", "reserva", T, int(1, 90, { list: 6 })),
  r("PAUSE_NO_ADVANCE", "SUSPENSAO_SEM_ANTECIPAR", "faltas", "Suspensão por falta trava a antecipação", "Sim: suspensa por falta, a pessoa não antecipa dinheiro. O Pix da semana sai normalmente. Não: ela antecipa do mesmo jeito.", "sim ou não", "reserva", T, { options: [[true, "Sim"], [false, "Não"]], ...ASK }),
  r("ABSENCE_WINDOW", "FALTAS_JANELA_DIAS", "faltas", "Janela das faltas", "As faltas somam dentro destes dias. Depois, a conta zera.", "dias", "reserva", T, int(1, 365)),
  r("UNDO_ABSENCE", "FALTA_DESFAZER_H", "faltas", "Prazo para desfazer uma falta", "Quantas horas a loja tem para desfazer uma falta marcada por engano, contadas de quando marcou. Depois, só pelo suporte.", "h", "reserva", E, int(1, 168)),
  r("PAUSE_UNCONFIRMED", "SUSPENSAO_SEM_CONFIRMAR_H", "faltas", "Suspensão de quem não confirma", "Horas de suspensão de quem não confirmou no prazo. 0 desliga: a pessoa só perde o lugar.", "h", "reserva", T, int(0, 720, { off: 0, ...ASK })),
  r("CHECKIN_FROM", "ENTRADA_ANTES_MIN", "horas", "Entrada antecipada", "Quantos minutos antes do início o check-in abre.", "min", "missao", T, int(0, 180, { per: 60, ...ASK })),
  r("CHECKOUT_UNTIL", "SAIDA_ATE_MIN", "horas", "Saída depois do fim", "Até quantos minutos depois do fim o check-out ainda vale. Depois disso, a pessoa informa os horários e a loja confere.", "min", "missao", T, int(5, 180, { per: 60, ...ASK })),
  r("TOLERANCE", "TOLERANCIA_MIN", "horas", "Tolerância", "Até esta diferença, a pessoa recebe o combinado inteiro.", "min", "missao", T, int(0, 60, { per: 60, ...ASK })),
  r("EXTRA_MAX", "EXTRA_MAX_H", "horas", "Hora extra máxima", "Quanto tempo a mais a loja pode pedir em uma missão.", "h", "missao", T, { min: 0.5, max: 6, step: 0.5, ...ASK }),
  r("RATE_KIND", "VALOR_HORA_TIPO", "publicar", "Quem decide o valor da hora", "Fixo: vale o valor da função. Mínimo: a empresa pode pagar mais, nunca menos. Sugerido: a empresa muda como quiser, entre o piso e o teto.", "", "missao", E, { options: [["fixo", "Fixo"], ["minimo", "Mínimo"], ["sugerido", "Sugerido"]], ...ASK }),
  r("RATE_MIN", "VALOR_HORA_PISO", "publicar", "Piso do valor da hora", "O menor valor por hora quando a empresa decide. Vale antes do adicional. 0 é sem piso.", "R$", "missao", E, { min: 0, max: 1000, step: 0.01, off: 0, ...ASK }),
  r("RATE_MAX", "VALOR_HORA_TETO", "publicar", "Teto do valor da hora", "O maior valor por hora que a empresa pode escolher. Vale antes do adicional. 0 é sem teto.", "R$", "missao", E, { min: 0, max: 1000, step: 0.01, off: 0, ...ASK }),
  r("HOURS_MIN", "HORAS_MIN", "publicar", "Duração mínima", "A menor duração de uma missão.", "h", "missao", E, { min: 0.5, max: 24, step: 0.5, ...ASK }),
  r("HOURS_MAX", "HORAS_MAX", "publicar", "Duração máxima", "A maior duração de uma missão.", "h", "missao", E, { min: 1, max: 24, step: 0.5, ...ASK }),
  r("SEATS_MAX", "VAGAS_MAX", "publicar", "Lugares por missão", "O máximo de pessoas em uma missão.", "lugares", "missao", E, int(1, 200, ASK)),
  r("MONTHS_AHEAD", "MESES_A_FRENTE", "publicar", "Antecedência máxima", "Até quantos meses à frente a empresa publica.", "meses", "missao", E, int(1, 12, ASK)),
  r("BONUS", "ADICIONAIS", "publicar", "Adicionais", "Porcentagens que a empresa pode oferecer sobre o valor da hora.", "%", "missao", E, int(0, 200, { list: 12, rising: true, keep: [0], ...ASK })),
  r("MIN_RATING", "NOTAS_MINIMAS", "publicar", "Notas mínimas", "Notas que a empresa pode exigir de quem reserva.", "estrelas", "missao", E, { min: 0, max: 5, step: 0.1, list: 6, rising: true, keep: [0], ...ASK }),
  r("FIRST_SCORE", "PRIMEIRA_PONTUACAO", "perfil", "Pontuação inicial", "Com quantos pontos uma conta nova começa.", "pontos", "agora", A, int(0, 100)),
  r("NEAR_KM", "PERTO_KM", "perfil", "Aviso de missão perto", "Até quantos quilômetros da pessoa uma missão nova vira o aviso Missão perto de você.", "km", "agora", A, int(1, 200, ASK)),
  r("RATE_ASK_DAYS", "NOTA_NO_INICIO_DIAS", "perfil", "Pedir nota no Início", "Por quantos dias depois da missão o Início pede a nota da loja. Com 0, não pede. Em Missões, dá para avaliar sempre.", "dias", "agora", A, int(0, 60, ASK)),
  r("PROOF_DAYS", "CARTEIRA_ANALISE_DIAS", "perfil", "Análise da carteira de trabalho", "Prazo para a equipe responder a carteira enviada.", "dias úteis", "agora", A, int(1, 30)),
  r("CLASS_SEATS", "TURMA_LUGARES", "perfil", "Lugares por turma", "Com quantos lugares uma turma nova começa. Cada turma pode ter o seu número.", "lugares", "turma", [], int(1, 500, ASK)),
  r("CLASS_CANCEL_UNTIL", "TURMA_CANCELA_ATE_H", "perfil", "Cancelar a inscrição em turma", "Até quantas horas antes do começo a pessoa pode cancelar e liberar o lugar. 0 é até o começo.", "h", "inscricao", A, int(0, 168, ASK)),
  r("COURSE_VIDEO_WHOLE", "CURSO_VIDEO_INTEIRO", "perfil", "Assistir ao vídeo até o fim", "Sim: a aula em vídeo só pode ser concluída depois que o vídeo termina. Não: a pessoa pode seguir quando quiser.", "", "agora", A, { options: [[true, "Sim"], [false, "Não"]], ...ASK }),
  r("COURSE_VIDEO_MB", "CURSO_VIDEO_MB", "perfil", "Tamanho do vídeo do curso", "O maior vídeo que a equipe pode pôr em uma aula. Quanto maior, mais espaço ocupa e mais internet gasta de quem assiste.", "MB", "arquivo", [], int(20, 1000, { step: 10, ...ASK })),
  r("INVITE_DAYS", "CONVITE_DIAS", "contas", "Validade do convite", "Quantos dias o gestor convidado tem para aceitar.", "dias", "convite", E, int(1, 30, ASK)),
  r("FRAUD_BLOCKS_ACCOUNT", "FRAUDE_BLOQUEIA_CONTA", "contas", "Suspeita de fraude bloqueia reservas da conta toda", "Sim: a pessoa não faz reserva nova em nenhuma função até a equipe confirmar ou limpar o alerta. Não: só fica sem a função do documento. Só vale quando a equipe marca a suspeita.", "", "alerta", [], { options: [[true, "Sim"], [false, "Não"]] }),
  r("FRAUD_BLOCKS_COMPANY", "FRAUDE_BLOQUEIA_EMPRESA", "contas", "Suspeita de fraude em documento de empresa bloqueia publicações novas", "Sim: a empresa não publica missão nova até a equipe limpar o alerta. O que já foi publicado, as horas e os pagamentos continuam. Só vale quando a equipe marca a suspeita.", "", "alerta", [], { options: [[true, "Sim"], [false, "Não"]] }),
  r("PROXY_NEEDS_PAPER", "PROCURADOR_PRECISA_PROCURACAO", "contas", "Procurador precisa de procuração aprovada para publicar", "Sim: quem abriu a conta da empresa com procuração não publica nem aumenta lugares até a equipe aprovar a procuração. Gestor convidado também espera, se a empresa não tiver sócio com o contrato social aprovado. O sócio não depende dela. O que já foi publicado, as horas e o saldo continuam.", "", "agora", [], { options: [[true, "Sim"], [false, "Não"]] }),
  r("CHECKING_JOINS_CLASS", "VERIFICACAO_ENTRA_TURMA", "contas", "Conta em verificação pode se inscrever em curso presencial", "Não: a pessoa só se inscreve depois que a equipe limpar o alerta. Quem já está inscrito não perde o lugar.", "", "inscricao", [], { options: [[true, "Sim"], [false, "Não"]], ...ASK }),
  r("KEY_RECENT_DAYS", "CHAVE_PIX_RECENTE_DIAS", "contas", "Alerta de chave Pix trocada", "Por quantos dias depois da troca o Pix da pessoa aparece com alerta, para a equipe conferir antes de pagar. A troca feita depois do pedido sempre aparece. 0 deixa só essa.", "dias", "agora", [], int(0, 90, ASK)),
  r("PIX_HOURS", "FATURA_PIX_H", "dinheiro", "Validade do Pix da fatura", "Por quantas horas o código Pix de uma fatura vale.", "h", "cobranca", E, int(1, 168, ASK)),
  r("SLIP_DAYS", "BOLETO_DIAS", "dinheiro", "Prazo do boleto", "Quantos dias, no mínimo, a empresa tem para pagar um boleto gerado agora.", "dias", "cobranca", E, int(1, 30, ASK)),
  r("PAID_NOTICE_DAYS", "PAGAMENTO_INFORMADO_DIAS", "dinheiro", "Espera do pagamento informado", "Quando a empresa diz que já pagou, por quantos dias não dá para gerar outra cobrança da mesma fatura.", "dias", "cobranca", E, int(1, 30, ASK)),
  r("BILL_WARN_DAYS", "FATURA_AVISA_DIAS", "dinheiro", "Aviso antes do vencimento", "Quantos dias antes de vencer a empresa recebe o aviso da fatura. 0 avisa só no dia.", "dias", "fatura", E, int(0, 15, ASK)),
  r("BILL_GRACE_DAYS", "FATURA_LIBERADA_DIAS", "dinheiro", "Folga depois de liberar", "Quando a equipe libera uma empresa com fatura vencida, por quantos dias ela publica antes de um novo bloqueio.", "dias", "fatura", E, int(1, 60, ASK)),
  r("TOPUP", "RECARGAS_PRONTAS", "dinheiro", "Valores prontos de recarga", "Os valores que a tela sugere na recarga. A empresa também pode escrever outro.", "R$", "agora", E, int(1, 10000000, { list: 6, rising: true, ...ASK })),
  r("TOPUP_SHOWN_DAYS", "RECARGA_NA_TELA_DIAS", "dinheiro", "Recarga antiga na tela", "Por quantos dias uma recarga resolvida ou vencida continua na lista da empresa.", "dias", "agora", E, int(1, 365, ASK)),
  r("TOPUP_PROOF", "RECARGA_COMPROVANTE", "dinheiro", "Comprovante obrigatório na recarga", "Sim: a empresa só avisa que pagou depois de anexar o comprovante do Pix. Não: anexar é opcional. A recarga que cai sozinha pela Efí nunca pede.", "sim ou não", "recarga", E, { options: [[true, "Sim"], [false, "Não"]] }),
  r("LIMIT_WARN", "LIMITE_AVISO_PCT", "dinheiro", "Aviso do limite do mês", "Com quantos por cento do limite de gastos do mês a empresa recebe o aviso.", "%", "agora", E, int(1, 100, ASK)),
  r("NIGHT_FROM", "MADRUGADA_DE_H", "publicar", "Noite começa", "A partir desta hora a tela sugere o adicional da noite.", "h", "agora", E, int(12, 23, ASK)),
  r("NIGHT_TO", "MADRUGADA_ATE_H", "publicar", "Noite termina", "Missão que começa antes desta hora também recebe a sugestão da noite.", "h", "agora", E, int(0, 11, ASK)),
  r("NIGHT_BONUS", "ADICIONAL_NOITE_PCT", "publicar", "Adicional sugerido à noite", "A tela sugere o maior adicional da lista que não passe deste.", "%", "agora", E, int(0, 200, ASK)),
  r("SUNDAY_BONUS", "ADICIONAL_DOMINGO_PCT", "publicar", "Adicional sugerido no domingo", "A tela sugere o maior adicional da lista que não passe deste.", "%", "agora", E, int(0, 200, ASK)),
  r("OPTIONAL_BONUS", "ADICIONAL_FACULTATIVO_PCT", "publicar", "Adicional sugerido em ponto facultativo", "A tela sugere o maior adicional da lista que não passe deste.", "%", "agora", E, int(0, 200, ASK)),
  r("HOLIDAY_BONUS", "ADICIONAL_FERIADO_PCT", "publicar", "Adicional sugerido em feriado", "A tela sugere o maior adicional da lista que não passe deste.", "%", "agora", E, int(0, 200, ASK)),
  r("SEAT_WARN", "VAGA_VAZIA_H", "publicar", "Aviso de lugar vazio", "Quantas horas antes do início a empresa é avisada de que ainda falta gente.", "h", "agora", E, int(1, 168, ASK)),
  r("DELAYS", "ATRASOS", "reserva", "Tempos de atraso", "Os minutos que a pessoa pode escolher para avisar a loja que vai atrasar.", "min", "agora", T, int(5, 240, { list: 6, rising: true, ...ASK })),
  r("WEIGHT_RATING", "PESO_NOTA", "reputacao", "Peso da nota", "Quantos dos 100 pontos vêm da nota das lojas. Os três pesos precisam somar 100.", "pontos", "pontuacao", A, int(0, 100, ASK)),
  r("WEIGHT_PRESENCE", "PESO_PRESENCA", "reputacao", "Peso da presença", "Quantos dos 100 pontos vêm da presença.", "pontos", "pontuacao", A, int(0, 100, ASK)),
  r("WEIGHT_DONE", "PESO_EXPERIENCIA", "reputacao", "Peso da experiência", "Quantos dos 100 pontos vêm das missões feitas.", "pontos", "pontuacao", A, int(0, 100, ASK)),
  r("VETERAN", "EXPERIENCIA_MISSOES", "reputacao", "Missões para a experiência cheia", "Com quantas missões feitas a pessoa ganha todos os pontos da experiência.", "missões", "pontuacao", A, int(1, 1000, ASK)),
  r("SCORE_FOR", "PONTUACAO_VALE", "reputacao", "Troca dos pesos vale para", "Todos: a pontuação de todo mundo muda na hora. Novas: cada missão conta com os pesos do dia em que foi publicada.", "", "agora", A, { options: [["todos", "Todos, na hora"], ["novas", "Só as missões novas"]], ...ASK }),
  r("TRUST_RATING", "SELO_CONFIANCA_NOTA", "reputacao", "Conquista Confiança: nota", "A nota mínima para ter a conquista.", "estrelas", "missao", A, { min: 0, max: 5, step: 0.1, ...ASK }),
  r("TRUST_DONE", "SELO_CONFIANCA_MISSOES", "reputacao", "Conquista Confiança: missões", "Quantas missões feitas a conquista pede.", "missões", "missao", A, int(1, 500, ASK)),
  r("PUNCTUAL_RATE", "SELO_PONTUAL_PCT", "reputacao", "Conquista Pontual: presença", "A presença mínima para ter a conquista.", "%", "missao", A, int(1, 100, ASK)),
  r("PUNCTUAL_DONE", "SELO_PONTUAL_MISSOES", "reputacao", "Conquista Pontual: missões", "Quantas missões feitas a conquista pede.", "missões", "missao", A, int(1, 500, ASK)),
  r("GOAL_DONE", "META_MISSOES", "reputacao", "Metas: missões", "Com quantas missões feitas a pessoa ganha cada uma das cinco conquistas. Quem já ganhou não perde.", "missões", "agora", A, int(1, 10000, { list: 5, exact: true, rising: true, ...ASK })),
  r("GOAL_ROLES", "META_FUNCOES", "reputacao", "Meta: funções diferentes", "Em quantas funções a pessoa precisa trabalhar. Quem já ganhou não perde.", "funções", "agora", A, int(1, 60, ASK)),
  r("GOAL_PAYOUTS", "META_PIX", "reputacao", "Meta: repasses", "Quantos repasses a pessoa precisa receber. Quem já ganhou não perde.", "repasses", "agora", A, int(1, 1000, ASK)),
  r("GOAL_RATING", "META_NOTA", "reputacao", "Meta: nota", "A nota da conquista Muito bem avaliado. Quem já ganhou não perde.", "estrelas", "agora", A, { min: 1, max: 5, step: 0.1, ...ASK }),
  r("GOAL_FIVES", "META_CINCO", "reputacao", "Metas: cinco estrelas", "Quantas avaliações com cinco estrelas para cada uma das duas conquistas. Quem já ganhou não perde.", "avaliações", "agora", A, int(1, 10000, { list: 2, exact: true, rising: true, ...ASK })),
  r("GOAL_COURSES", "META_CURSOS", "reputacao", "Metas: cursos", "Quantos cursos concluídos para cada uma das duas conquistas. Quem já ganhou não perde.", "cursos", "agora", A, int(1, 60, { list: 2, exact: true, rising: true, ...ASK })),
  r("COVER_BEFORE", "SEGURO_ANTES_H", "seguro", "Seguro: antes da missão", "Quantas horas antes do início o seguro já vale. Siga a apólice.", "h", "missao", T, int(0, 24, ASK)),
  r("COVER_AFTER", "SEGURO_DEPOIS_H", "seguro", "Seguro: depois da missão", "Quantas horas depois do fim o seguro ainda vale. Siga a apólice.", "h", "missao", T, int(0, 24, ASK)),
  r("USAGE_KEEP", "USO_GUARDA_MESES", "contas", "Guarda dos dados de uso", "Por quantos meses ficam as contagens de telas abertas, que não dizem de quem são.", "meses", "agora", [], int(1, 60, ASK)),
  r("ACCESS_KEEP", "GUARDA_ACESSO_MESES", "contas", "Guarda dos registros de acesso", "Por quantos meses o IP e a data dos acessos ficam guardados depois que a pessoa exclui a conta. A lei pede pelo menos 6.", "meses", "exclusao", T, int(6, 120, ASK)),
  r("PAPERS_KEEP", "GUARDA_DOCUMENTOS_MESES", "contas", "Guarda dos documentos", "Por quantos meses RG, selfie e carteira de trabalho ficam guardados depois que a pessoa exclui a conta. Com 0, são apagados na hora.", "meses", "exclusao", T, int(0, 120, { off: 0, ...ASK })),
  r("CONTRACT_KEEP", "GUARDA_CONTRATO_MESES", "contas", "Guarda do contrato da empresa", "Por quantos meses o contrato social e a procuração ficam guardados depois que a empresa encerra. Com 0, ficam sem prazo.", "meses", "encerramento", E, int(0, 240, { off: 0, ...ASK })),
  r("FILE_MB", "ARQUIVO_MB", "contas", "Tamanho dos documentos", "O maior documento que a pessoa ou a empresa pode enviar.", "MB", "arquivo", T, int(2, 25, ASK)),
  r("ATTACH_MB", "ANEXO_MB", "contas", "Tamanho dos anexos do suporte", "O maior PDF que cabe em uma mensagem. A foto é diminuída no próprio aparelho.", "MB", "arquivo", T, int(1, 25)),
  r("ATTACH_EACH", "ANEXOS_POR_MENSAGEM", "contas", "Anexos por mensagem", "Quantas fotos ou PDFs cabem em cada mensagem do suporte.", "anexos", "arquivo", T, int(1, 10, ASK)),
  r("DRAFT_DAYS", "RASCUNHO_DIAS", "contas", "Cadastro abandonado", "Depois de quantos dias sem mexer os dados de um cadastro não enviado são apagados.", "dias", "agora", T, int(30, 365, ASK)),
  r("SHIRT_PRICE", "CAMISETA_VALOR", "dinheiro", "Valor da camiseta", "Quanto a pessoa paga, por Pix, ao pedir a camiseta. Com 0, ela não paga nada.", "R$", "camiseta", A, { min: 0, max: 1000, step: 0.01, off: 0 }),
  r("SHIRT_DELIVERY", "CAMISETA_ENTREGA", "dinheiro", "Entrega da camiseta", "Quanto a pessoa paga a mais para receber em casa. Com 0, a entrega já está no valor.", "R$", "camiseta", A, { min: 0, max: 1000, step: 0.01, off: 0 }),
  r("SHIRT_DAYS_FROM", "CAMISETA_PRAZO_DE", "contas", "Prazo da camiseta: de", "Em quantos dias, no mínimo, a camiseta chega depois do pedido confirmado.", "dias", "camiseta", A, int(1, 90)),
  r("SHIRT_DAYS_TO", "CAMISETA_PRAZO_ATE", "contas", "Prazo da camiseta: até", "Em quantos dias, no máximo, a camiseta chega depois do pedido confirmado.", "dias", "camiseta", A, int(1, 90)),
  r("PLACE", "LOCALIZACAO_LIGADA", "horas", "Localização durante a missão", "Sim: do check-in ao check-out, com o aplicativo aberto, a equipe vê onde a pessoa está. Não: nada é pedido nem guardado.", "sim ou não", "agora", A, { options: [[true, "Sim"], [false, "Não"]] }),
  r("PLACE_REQUIRED", "LOCALIZACAO_OBRIGATORIA", "horas", "Localização obrigatória no check-in", "Sim: sem liberar a localização, o check-in não abre. Não: a pessoa entra do mesmo jeito.", "sim ou não", "reserva", A, { options: [[true, "Sim"], [false, "Não"]] }),
  r("PLACE_EVERY", "LOCALIZACAO_CADA_MIN", "horas", "Atualizar a localização a cada", "De quantos em quantos minutos o aplicativo aberto manda onde a pessoa está.", "min", "agora", A, int(1, 60, ASK)),
  r("PLACE_KEEP", "LOCALIZACAO_GUARDA_DIAS", "contas", "Guarda da localização", "Por quantos dias a equipe ainda vê onde a pessoa estava. Depois, é apagada.", "dias", "agora", A, int(1, 365, ASK)),
  r("SHIRT_REMIND", "CAMISETA_LEMBRA_H", "contas", "Lembrete da camiseta", "Quantas horas antes da missão a pessoa que ainda não recebeu a camiseta é lembrada. Só vale com a camiseta obrigatória.", "h", "agora", [], int(2, 168, ASK)),
  r("NOTICE_HOURS", "AVISO_VALE_H", "contas", "Aviso atrasado", "Por quantas horas um aviso que não saiu ainda pode ser enviado. Depois disso, ele não vai mais ao celular nem ao e-mail.", "h", "agora", [], int(1, 168, ASK)),
  r("OWNER_NEEDS_ACCEPT", "TROCA_EMPRESA_PEDE_ACEITE", "contas", "Razão social ou CNPJ novos pedem novo aceite", "Sim: autônomos e empresas aceitam os termos de novo quando a empresa responsável muda. Não: o texto muda, sem pedir aceite.", "sim ou não", "aceite", [], { options: [[true, "Sim"], [false, "Não"]], ...ASK }),
  r("TEAM_SESSION_HOURS", "SESSAO_EQUIPE_H", "contas", "Sessão do painel", "Depois de quantas horas sem uso a equipe precisa entrar de novo, com senha e código. Mesmo usando todo dia, a entrada vale no máximo 7 dias.", "h", "sessao", [], int(1, 72, ASK)),
  r("TERM_CADASTROS", "PRAZO_CADASTROS_H", "prazos", "Prazo: análise de cadastro", "Em quantas horas corridas a equipe quer resolver um cadastro enviado. 0 é sem prazo.", "h", "prazo", [], int(0, 1440, { off: 0 })),
  r("TERM_REVISOES", "PRAZO_REVISOES_H", "prazos", "Prazo: revisão de cadastro", "Em quantas horas corridas a equipe quer resolver quem pediu para rever a recusa do cadastro. 0 é sem prazo.", "h", "prazo", [], int(0, 1440, { off: 0 })),
  r("TERM_DOCUMENTOS", "PRAZO_DOCUMENTOS_H", "prazos", "Prazo: documentos", "Em quantas horas corridas a equipe quer resolver um documento enviado. A carteira de trabalho tem o prazo dela. 0 é sem prazo.", "h", "prazo", [], int(0, 1440, { off: 0 })),
  r("TERM_ALERTAS", "PRAZO_ALERTAS_H", "prazos", "Prazo: contas em verificação", "Em quantas horas corridas a equipe quer resolver uma conta em verificação. 0 é sem prazo.", "h", "prazo", [], int(0, 1440, { off: 0 })),
  r("TERM_VINCULOS", "PRAZO_VINCULOS_H", "prazos", "Prazo: ligação com a empresa", "Em quantas horas corridas a equipe quer resolver um gestor sem a ligação definida. 0 é sem prazo.", "h", "prazo", [], int(0, 1440, { off: 0 })),
  r("TERM_TURMAS", "PRAZO_TURMAS_H", "prazos", "Prazo: presença em turma", "Em quantas horas corridas a equipe quer resolver a marcação de presença, contada do fim da turma. 0 é sem prazo.", "h", "prazo", [], int(0, 1440, { off: 0 })),
  r("TERM_HORAS", "PRAZO_HORAS_H", "prazos", "Prazo: horas em desacordo", "Em quantas horas corridas a equipe quer resolver horas em que pessoa e loja não concordam. 0 é sem prazo.", "h", "prazo", [], int(0, 1440, { off: 0 })),
  r("TERM_NEGADAS", "PRAZO_NEGADAS_H", "prazos", "Prazo: entrada negada", "Em quantas horas corridas a equipe quer resolver uma entrada negada em que a loja discorda. 0 é sem prazo.", "h", "prazo", [], int(0, 1440, { off: 0 })),
  r("TERM_SUSPENSOES", "PRAZO_SUSPENSOES_H", "prazos", "Prazo: justificativa de falta", "Em quantas horas corridas a equipe quer resolver a justificativa de uma falta. 0 é sem prazo.", "h", "prazo", [], int(0, 1440, { off: 0 })),
  r("TERM_CONTESTACOES", "PRAZO_CONTESTACOES_H", "prazos", "Prazo: valores contestados", "Em quantas horas corridas a equipe quer resolver um valor contestado. 0 é sem prazo.", "h", "prazo", [], int(0, 1440, { off: 0 })),
  r("TERM_AVALIACOES", "PRAZO_AVALIACOES_H", "prazos", "Prazo: notas contestadas", "Em quantas horas corridas a equipe quer resolver uma nota contestada. 0 é sem prazo.", "h", "prazo", [], int(0, 1440, { off: 0 })),
  r("TERM_RETIDOS", "PRAZO_RETIDOS_H", "prazos", "Prazo: valores retidos", "Em quantas horas corridas a equipe quer resolver um valor retido. 0 é sem prazo.", "h", "prazo", [], int(0, 1440, { off: 0 })),
  r("TERM_SUPORTE", "PRAZO_SUPORTE_H", "prazos", "Prazo: suporte", "Em quantas horas corridas a equipe quer resolver uma mensagem do suporte. 0 é sem prazo.", "h", "prazo", [], int(0, 1440, { off: 0 })),
  r("TERM_SEGURO", "PRAZO_SEGURO_H", "prazos", "Prazo: relato de acidente", "Em quantas horas corridas a equipe quer resolver um relato de acidente. 0 é sem prazo.", "h", "prazo", [], int(0, 1440, { off: 0 })),
  r("TERM_CONTAS", "PRAZO_CONTAS_H", "prazos", "Prazo: pedidos da conta", "Em quantas horas corridas a equipe quer resolver um pedido de revisão da conta. 0 é sem prazo.", "h", "prazo", [], int(0, 1440, { off: 0 })),
  r("TERM_RECARGAS", "PRAZO_RECARGAS_H", "prazos", "Prazo: conferência de recarga", "Em quantas horas corridas a equipe quer resolver uma recarga que a empresa informou que pagou. 0 é sem prazo.", "h", "prazo", [], int(0, 1440, { off: 0 })),
  r("TERM_PIX_FALHOU", "PRAZO_PIX_FALHOU_H", "prazos", "Prazo: Pix que falhou", "Em quantas horas corridas a equipe quer resolver um Pix que falhou. 0 é sem prazo.", "h", "prazo", [], int(0, 1440, { off: 0 })),
  r("TERM_ENCERRAMENTOS", "PRAZO_ENCERRAMENTOS_H", "prazos", "Prazo: encerramento de empresa", "Em quantas horas corridas a equipe quer resolver um pedido de encerramento. 0 é sem prazo.", "h", "prazo", [], int(0, 1440, { off: 0 })),
  r("TERM_COMUNIDADE", "PRAZO_COMUNIDADE_H", "prazos", "Prazo: Comunidade", "Em quantas horas corridas a equipe quer resolver uma publicação que espera aprovação, foi denunciada ou contestada. 0 é sem prazo.", "h", "prazo", [], int(0, 1440, { off: 0 })),
  r("TERM_CAMISETAS", "PRAZO_CAMISETAS_H", "prazos", "Prazo: camisetas", "Em quantas horas corridas a equipe quer resolver um pedido de camiseta. 0 é sem prazo.", "h", "prazo", [], int(0, 1440, { off: 0 })),
  r("TERM_DICAS", "PRAZO_DICAS_H", "prazos", "Prazo: dicas", "Em quantas horas corridas a equipe quer resolver uma dica enviada. 0 é sem prazo.", "h", "prazo", [], int(0, 1440, { off: 0 })),
  r("MONEY_MODE", "MODO_FINANCEIRO", "gateway", "Modo financeiro", "Manual: a equipe confere o que entra e faz cada Pix. Automático: a Efí recebe e paga sozinha.", "", "modo", [], { options: [["manual", "Manual"], ["automatico", "Automático, pela Efí"]], ...ASK }),
  r("FEE_FROM", "COBRANCA_TAXA", "gateway", "De onde sai a taxa", "Por cima: a empresa paga o valor da pessoa mais a taxa. Descontada: a taxa sai do valor que a pessoa recebe.", "", "missao", [], { options: [["adicional_empresa", "Por cima, paga pela empresa"], ["desconto_trabalhador", "Descontada de quem trabalha"]], ...ASK }),
  r("GATEWAY_TEST_HOURS", "GATEWAY_TESTE_VALE_H", "gateway", "Validade do teste de conexão", "Por quantas horas um teste que deu certo serve para pôr a credencial para valer.", "h", "agora", [], int(1, 168, ASK)),
  r("GATEWAY_OLD_DAYS", "GATEWAY_ANTIGA_DIAS", "gateway", "Credencial antiga ainda lê avisos", "Por quantos dias a credencial trocada continua lendo os avisos da Efí, que podem chegar até 30 dias depois.", "dias", "credencial", [], int(30, 90, ASK)),
  r("GATEWAY_WARN_DAYS", "GATEWAY_AVISA_DIAS", "gateway", "Aviso do certificado", "Quantos dias antes de o certificado vencer os donos recebem um aviso em cada.", "dias", "agora", [], int(1, 90, { list: 6, rising: true, ...ASK })),
  r("GATEWAY_FEE_BY", "TARIFA_GATEWAY", "gateway", "Quem paga a tarifa da Efí", "Na recarga, a tarifa do gateway sai do Ponto União ou é somada para a empresa. Quem trabalha nunca paga.", "", "recarga", [], { options: [["ponto_uniao", "O Ponto União"], ["empresa", "A empresa"]], ...ASK }),
  r("RETRY_MIN", "SAIDA_TENTA_MIN", "gateway", "Nova tentativa de Pix", "De quantos em quantos minutos o sistema tenta de novo quando a Efí para de aceitar os Pix.", "min", "agora", [], int(15, 1440, ASK)),
  r("LIFE", "VIDA_LIGADA", "modulos", "Vida", "Texto do dia e o que a pessoa guarda nele.", "sim ou não", "modulo", [], { options: [[true, "Sim"], [false, "Não"]] }),
  r("COMMUNITY", "COMUNIDADE_LIGADA", "modulos", "Comunidade", "Conversas entre quem trabalha, pontos e sugestão de dica. Começa desligada. Desligada, o atalho some e ninguém publica nem envia dica; quem já participou ainda lê, apaga e sai.", "sim ou não", "modulo", [], { options: [[true, "Sim"], [false, "Não"]] }),
  r("SHIRT", "CAMISETA_LIGADA", "modulos", "Camiseta", "Pedido de camiseta. Desligada, o que já foi pedido segue até a entrega.", "sim ou não", "modulo", [], { options: [[true, "Sim"], [false, "Não"]] }),
  r("SHIRT_REQUIRED", "CAMISETA_OBRIGATORIA", "reserva", "Camiseta obrigatória", "Sim: só faz o check-in quem a equipe marcou que recebeu a camiseta. Não: a camiseta é escolha da pessoa. Com a parte Camiseta desligada, ela não é pedida.", "sim ou não", "reserva", T, { options: [[true, "Sim"], [false, "Não"]], ...ASK }),
  r("SHIRT_TO_BOOK", "CAMISETA_NA_RESERVA", "reserva", "Camiseta para reservar", "Sim: só reserva quem já tem a camiseta. Não: a pessoa reserva sem ela, e a camiseta só é pedida no check-in. Vale com a camiseta obrigatória.", "sim ou não", "agora", T, { options: [[true, "Sim"], [false, "Não"]], ...ASK }),
  r("INSURANCE", "SEGURO_LIGADO", "modulos", "Seguro", "Tela e pedidos do seguro. Desligado, quem tem missão publicada antes ainda pode registrar.", "sim ou não", "modulo", [], { options: [[true, "Sim"], [false, "Não"]] }),
  r("COURSES", "CURSOS_LIGADOS", "modulos", "Cursos", "Cursos no aplicativo. Só desliga quando nenhuma função ligada nem missão aberta pedir curso.", "sim ou não", "modulo", [], { options: [[true, "Sim"], [false, "Não"]] }),
  r("CLASSES", "TURMAS_LIGADAS", "modulos", "Cursos presenciais", "Inscrição em turma. Desligados, as turmas já marcadas acontecem.", "sim ou não", "modulo", [], { options: [[true, "Sim"], [false, "Não"]] }),
  r("ADVANCE", "ANTECIPACAO_LIGADA", "modulos", "Antecipação", "Receber antes do dia do repasse. Desligada, o que já foi pedido é pago.", "sim ou não", "modulo", [], { options: [[true, "Sim"], [false, "Não"]] }),
];
/** Por nome. Funções e dados para receber têm tela própria e não cabem em um número. */
export const RULE = { ...Object.fromEntries(RULE_LIST.map((x) => [x.id, x])), ROLES: { id: "ROLES", api: "FUNCOES", name: "Funções e valor da hora", scope: "missao", when: WHEN.missao, seen: T }, PAY_TO: { id: "PAY_TO", api: "RECEBER", name: "Dados para receber", scope: "recarga", when: WHEN.recarga, seen: [] } };

/** As que uma função pode ter diferentes da geral. As mesmas de POR_FUNCAO, na API. A exceção mora na função, em `rules`; sem a chave, vale a geral. */
export const BY_ROLE = ["RATE_KIND", "RATE_MIN", "RATE_MAX", "COMPANY_FEE", "HOURS_MIN", "HOURS_MAX", "SEATS_MAX", "MONTHS_AHEAD", "BONUS", "MIN_RATING", "BOOK_AHEAD", "ROW_MAX",
  "CONFIRM_FROM", "CONFIRM_UNTIL", "CANCEL_UNTIL", "PAUSE_DAYS", "PAUSE_UNCONFIRMED", "UNDO_ABSENCE", "CHECKIN_FROM", "CHECKOUT_UNTIL", "TOLERANCE", "EXTRA_MAX"];
/** As regras gerais com as da função por cima. Use sempre que houver uma missão. */
export function forRole(values, roleId) {
  const own = values.ROLES?.find((x) => x.id === roleId)?.rules;
  return own ? { ...values, ...Object.fromEntries(Object.entries(own).filter(([k, v]) => BY_ROLE.includes(k) && v !== null && v !== undefined)) } : values;
}

const br = (n) => n.toLocaleString("pt-BR");
/** Nas taxas, duas casas exatas, como na API: com três, o código e o banco arredondariam diferente. */
const isStep = (v, step) => (step === 0.01 ? Number(v.toFixed(2)) === v : Math.abs(v / step - Math.round(v / step)) < 1e-6);
function errorOf(rule, value) {
  if (rule.options && !rule.options.some(([v]) => v === value)) return "Escolha uma das opções.";
  if (rule.options) return "";
  const numbers = rule.list ? value : [value];
  if (rule.list && !(Array.isArray(value) && value.length)) return "Deixe pelo menos um valor.";
  if (rule.exact && value.length !== rule.list) return `Use ${rule.list} valores.`;
  if (rule.list && value.length > rule.list) return `Use até ${rule.list} valores.`;
  for (const n of numbers) {
    const v = typeof n === "number" ? n * (rule.per || 1) : NaN;
    if (!Number.isFinite(v)) return "Digite um número.";
    if (v < rule.min - 1e-9) return `O mínimo é ${br(rule.min)}.`;
    if (v > rule.max + 1e-9) return `O máximo é ${br(rule.max)}.`;
    if (!isStep(v, rule.step)) return rule.step === 1 ? "Use um número inteiro." : rule.step === 0.01 ? "Use até duas casas depois da vírgula." : `Use de ${br(rule.step)} em ${br(rule.step)}.`;
  }
  if (rule.rising && value.some((n, i) => i && n <= value[i - 1])) return "Coloque do menor para o maior, sem repetir.";
  if (rule.keep?.some((n) => !value.includes(n))) return rule.id === "BONUS" ? "Mantenha o 0, que é sem adicional." : "Mantenha o 0, que é sem nota mínima.";
  return "";
}
/** O erro de um campo, para mostrar enquanto a pessoa edita. Vazio, está certo. */
export const ruleError = (id, value) => errorOf(RULE[id], value);
const LONG_DAY = 8, SCORE_RULES = ["WEIGHT_RATING", "WEIGHT_PRESENCE", "WEIGHT_DONE", "VETERAN"];
/** O que contar antes de salvar, igual à API. Não impede. */
export function ruleWarnings(before, after) {
  const longest = (v) => [["", v.HOURS_MAX], ...(v.ROLES ?? []).map((x) => [x.id, x.rules?.HOURS_MAX])], was = new Map(longest(before));
  const long = longest(after).some(([id, h]) => h > LONG_DAY && h !== was.get(id));
  const weights = SCORE_RULES.some((id) => before[id] !== after[id]), moved = before.SCORE_FOR !== after.SCORE_FOR;
  return [
    ...(long ? ["Confirme com o advogado antes de usar jornadas longas."] : []),
    ...((weights && after.SCORE_FOR === "todos") || moved ? ["A pontuação de quem já trabalha pode mudar na hora."] : []),
    ...(["ACCESS_KEEP", "PAPERS_KEEP", "CONTRACT_KEEP"].some((id) => before[id] !== after[id]) ? ["Autônomos e empresas vão precisar aceitar os termos de novo."] : []),
  ];
}
/** Cada função, já com as regras dela: trocar a geral pode brigar com uma exceção. */
function roleError(v) {
  for (const x of v.ROLES) {
    const own = forRole(v, x.id), says = (rule, text) => ({ rule, text: `${x.name}: ${text}` });
    for (const [id, value] of Object.entries(x.rules ?? {})) {
      const text = !BY_ROLE.includes(id) ? "Esta regra é igual para todas as funções." : errorOf(RULE[id], value);
      if (text) return says(id, text);
    }
    if (own.CONFIRM_UNTIL >= own.CONFIRM_FROM) return says("CONFIRM_UNTIL", "A confirmação precisa abrir antes de fechar.");
    if (own.HOURS_MIN > own.HOURS_MAX) return says("HOURS_MIN", "O mínimo de horas passou do máximo.");
    if (x.inactive) continue;
    const { RATE_KIND: kind, RATE_MIN: min, RATE_MAX: max } = own;
    if (min && max && min > max) return says("RATE_MIN", "O piso do valor da hora passou do teto.");
    if (kind !== "fixo" && max && x.rate > max) return says("RATE_MAX", "O valor da tabela passou do teto.");
    if (kind === "sugerido" && min && x.rate < min) return says("RATE_MIN", "O valor da tabela está abaixo do piso.");
  }
  return null;
}
/** Todas juntas, com o que uma cobra da outra. null ou { rule, text }. */
export function checkRules(v, before) {
  for (const x of RULE_LIST) { const text = errorOf(x, v[x.id]); if (text) return { rule: x.id, text }; }
  if (v.CONFIRM_UNTIL >= v.CONFIRM_FROM) return { rule: "CONFIRM_UNTIL", text: "A confirmação precisa abrir antes de fechar." };
  if (v.HOURS_MIN > v.HOURS_MAX) return { rule: "HOURS_MIN", text: "O mínimo de horas passou do máximo." };
  if (v.SHIRT_DAYS_FROM > v.SHIRT_DAYS_TO) return { rule: "SHIRT_DAYS_FROM", text: "O prazo mínimo da camiseta passou do máximo." };
  if (v.TOPUP_MIN > v.TOPUP_MAX) return { rule: "TOPUP_MIN", text: "A recarga mínima passou da máxima." };
  if (v.WEIGHT_RATING + v.WEIGHT_PRESENCE + v.WEIGHT_DONE !== 100) return { rule: "WEIGHT_RATING", text: "Os três pesos da pontuação precisam somar 100." };
  if (before.ROLES.some((a) => !v.ROLES.some((b) => b.id === a.id))) return { rule: "ROLES", text: "Não dá para tirar uma função que já existe. Desligue." };
  if (!v.ROLES.some((x) => !x.inactive)) return { rule: "ROLES", text: "Deixe pelo menos uma função ligada." };
  if (v.ROLES.some((x) => !x.name?.trim() || !(x.rate >= 1 && x.rate <= 1000))) return { rule: "ROLES", text: "Cada função precisa de nome e de um valor da hora entre R$ 1 e R$ 1.000." };
  return roleError(v);
}
const sorted = (v) => (Array.isArray(v) ? v.map(sorted) : v && typeof v === "object" ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sorted(v[k])])) : v);
const same = (a, b) => JSON.stringify(sorted(a)) === JSON.stringify(sorted(b));
const parts = { ROLES: (l) => Object.fromEntries(l.map((x) => [x.id, x])), PAY_TO: (x) => x };
/** [{ regra, item?, antes, depois }]. Função compara uma a uma; dado para receber, campo a campo. */
export const diffRules = (before, after) => Object.keys(after).flatMap((regra) => {
  if (!parts[regra]) return same(before[regra], after[regra]) ? [] : [{ regra, antes: before[regra], depois: after[regra] }];
  const [a, b] = [parts[regra](before[regra]), parts[regra](after[regra])];
  return [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((item) => !same(a[item], b[item])).map((item) => ({ regra, item, antes: a[item] ?? null, depois: b[item] ?? null }));
});
/** As que pedem a senha ao salvar, como na API (SO_DONO e RECEBER): mexem no dinheiro ou na entrada da equipe. */
export const WITH_PASSWORD = ["PAY_TO", "MONEY_MODE", "FEE_FROM", "GATEWAY_FEE_BY", "GATEWAY_TEST_HOURS", "GATEWAY_OLD_DAYS", "GATEWAY_WARN_DAYS", "RETRY_MIN", "TEAM_SESSION_HOURS"];
