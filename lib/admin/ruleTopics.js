/**
 * Onde cada regra de lib/ruleList.js aparece em Sistema, e como ela é dita. O teste regras-no-sistema acusa regra sem lugar.
 *   id       a regra                      name, text   na língua de quem lê
 *   example  (valor, todas) => a frase que muda junto com o controle
 *   start    com quanto liga o que estava desligado
 *   hour     o valor é uma hora do dia    each  (i, valor) => o nome de cada valor da lista    base  (todas) => o nome do 0 que não sai
 *   min, max (todas) => o limite que outra regra impõe, para nunca chegar a um par impossível
 *   own      quem desenha é o tópico, e não a linha comum
 *   show     (todas) => se o grupo ou a linha faz sentido agora
 */
import { WEEK, unitText } from "@/lib/admin/units";
import { brl } from "@/lib/themes";
import { folga, horas, suspensao } from "@/lib/regras-texto/escrever";

const dias = (n) => unitText(n, "dias"), missoes = (n) => unitText(n, "missões"), pct = (n) => unitText(n, "%"), h = (n) => `${n}h`;
const antes = (n) => (n ? `${horas(n)} antes do início` : "a hora do início");
const na = (d) => `${d === 0 || d === 6 ? "todo" : "toda"} ${WEEK[d][1]}`;
/** O valor da hora com um adicional, sobre R$ 20,00. */
const comAdicional = (p) => `Uma hora de R$ 20,00 passa a ${brl(20 * (1 + p / 100))}.`;
/** O adicional sugerido é o maior da lista que não passe do escolhido. */
const sugerido = (v, all) => { const p = Math.max(0, ...all.BONUS.filter((b) => b <= v)); return p ? `A tela sugere ${pct(p)}. ${comAdicional(p)}` : "A tela não sugere adicional."; };

export const RULE_TOPICS = {
  taxas: [
    { title: "Em cada missão", rules: [
      { id: "COMPANY_FEE", name: "Taxa da empresa", text: "Quanto a empresa paga a mais por missão. Quem trabalha não vê.", example: (v) => `Uma missão de R$ 100,00 custa ${brl(100 + v)} para a empresa. A pessoa recebe R$ 100,00, e ${v ? `${brl(v)} ${v < 2 ? "fica" : "ficam"} com você` : "nada fica com você"}.` },
      { id: "FEE_FROM", name: "Quem paga a taxa", own: true },
    ] },
    { title: "Recarga de saldo", text: "A empresa põe saldo antes, e cada missão usa um pedaço dele.", rules: [
      { id: "TOPUP_MIN", name: "Menor recarga", text: "O menor valor que a empresa pode pedir.", max: (a) => a.TOPUP_MAX },
      { id: "TOPUP_MAX", name: "Maior recarga", text: "O maior valor em um pedido só.", min: (a) => a.TOPUP_MIN },
      { id: "TOPUP", name: "Botões de valor", text: "Os valores prontos que a tela oferece. A empresa também pode digitar outro.", each: (i) => `${i + 1}º botão`, add: "Pôr mais um valor" },
      { id: "TOPUP_DAYS", name: "Prazo para pagar a recarga", text: "Depois dele, o pedido vence sozinho.", example: (v) => `Pediu hoje? Tem ${dias(v)} para pagar.` },
      { id: "TOPUP_PROOF", name: "Pedir o comprovante", text: "Ligado, a empresa só avisa que pagou depois de anexar o comprovante do Pix.", example: (v) => (v ? "Toda recarga chega para você com o comprovante." : "Pode chegar recarga sem comprovante.") },
      { id: "TOPUP_SHOWN_DAYS", name: "Recarga antiga na lista", text: "Por quanto tempo uma recarga já resolvida continua aparecendo para a empresa." },
      { id: "LOW_BALANCE", name: "Aviso de saldo baixo", text: "Abaixo deste valor, a loja recebe um aviso para recarregar.", example: (v) => (v ? `Com ${brl(v)} ou mais, ninguém é avisado.` : "Com zero, o aviso não sai.") },
      { id: "LIMIT_WARN", name: "Aviso do limite do mês", text: "A empresa escolhe quanto quer gastar por mês. O aviso sai quando chega nesta parte.", example: (v) => `Com limite de R$ 1.000,00, o aviso sai em ${brl(v * 10)}.` },
    ] },
    { title: "Para onde a empresa paga", rules: [{ id: "PAY_TO", own: true }] },
    { title: "Fatura", rules: [
      { id: "BILLING", name: "Fatura mensal", text: "Ligada, a empresa que você escolher paga depois das missões. Desligada, todas pagam antes, com saldo.", example: (v) => (v ? "Os ajustes da fatura estão logo abaixo." : "Ligue para ver os ajustes da fatura.") },
      { id: "DUE_DAY", name: "Dia do vencimento", text: "Sempre no mês seguinte ao das missões.", show: (a) => a.BILLING, example: (v) => `As missões de março vencem no dia ${v} de abril.` },
      { id: "BILL_WARN_DAYS", name: "Lembrete antes de vencer", text: "Quantos dias antes a empresa recebe o aviso.", show: (a) => a.BILLING, example: (v) => (v ? `O aviso sai ${dias(v)} antes.` : "O aviso sai só no dia do vencimento.") },
      { id: "BLOCK_DAYS", name: "Parar de publicar por atraso", text: "Quantos dias depois do vencimento a empresa deixa de publicar.", show: (a) => a.BILLING, example: (v) => (v ? `Com ${dias(v)} de atraso, ela para de publicar. O que já está marcado continua.` : "Ela para de publicar no dia seguinte ao vencimento.") },
      { id: "BILL_GRACE_DAYS", name: "Folga depois de liberar", text: "Você liberou uma empresa que ainda deve? Ela publica por este tempo antes de parar de novo.", show: (a) => a.BILLING },
      { id: "PIX_HOURS", name: "Validade do Pix da fatura", text: "Depois disso, a empresa gera outro código.", show: (a) => a.BILLING },
      { id: "SLIP_DAYS", name: "Prazo do boleto", text: "O mínimo de dias para pagar um boleto gerado agora.", show: (a) => a.BILLING },
      { id: "PAID_NOTICE_DAYS", name: "Espera depois de “já paguei”", text: "Enquanto você confere, a empresa não gera outra cobrança da mesma fatura.", show: (a) => a.BILLING },
    ] },
  ],
  repasse: [
    { title: "Pix da semana", rules: [{ id: "PAYOUT_DAY", name: "Dia do Pix", text: "O dia em que as pessoas recebem o que a loja já confirmou.", example: (v) => `O Pix cai ${na(v)}.` },
      { id: "PAYOUT_HOLIDAY", name: "Se cair em feriado", text: "Vale para feriado nacional, Carnaval e Corpus Christi.", example: (v) => ({ antes: "As pessoas recebem no dia útil anterior.", manter: "O dia não muda, mesmo no feriado." })[v] ?? "As pessoas recebem no próximo dia útil." }] },
    { title: "Receber antes", text: "Quem não quer esperar o dia do Pix pode antecipar. Para desligar de vez, use Partes ligadas e desligadas.", rules: [
      { id: "ADVANCE_FEE", name: "Taxa da antecipação", text: "Sai do valor de quem pede para receber antes.", example: (v) => (v ? `De R$ 100,00, a pessoa recebe ${brl(100 - v)}, e ${brl(v)} ${v < 2 ? "fica" : "ficam"} com você.` : "De R$ 100,00, a pessoa recebe tudo.") },
      { id: "ADVANCE_DAYS", name: "Prazo para pagar", text: "Quantos dias úteis você tem para fazer o Pix.", example: (v, a) => (v ? `Pediu na segunda? Recebe até ${h(a.ADVANCE_UNTIL)}, em ${unitText(v, "dias úteis")}.` : `Pediu cedo? Recebe no mesmo dia, até ${h(a.ADVANCE_UNTIL)}.`) },
      { id: "ADVANCE_UNTIL", name: "Até que horas", text: "A hora-limite do dia prometido.", hour: true },
    ] },
    { title: "Segurança", rules: [{ id: "KEY_RECENT_DAYS", name: "Alerta de chave trocada", text: "Por quantos dias depois da troca o Pix da pessoa aparece com alerta, para você conferir antes de pagar.", example: (v) => (v ? `Trocou a chave há menos de ${dias(v)}? O Pix pede a sua conferência.` : "Só alerta se a troca foi depois do pedido.") }] },
  ],
  automatico: [
    { title: "Como o dinheiro anda", rules: [{ id: "MONEY_MODE", own: true }] },
    { title: "Ajustes do pagamento automático", text: "Já vêm prontos. Mude só se precisar.", rules: [
      { id: "GATEWAY_FEE_BY", own: true },
      { id: "RETRY_MIN", name: "Tentar o Pix de novo", text: "Se a Efí parar de aceitar, de quanto em quanto tempo o sistema tenta outra vez." },
      { id: "GATEWAY_WARN_DAYS", name: "Aviso do certificado", text: "O certificado da Efí vence. Você recebe um aviso em cada um destes prazos antes.", each: (i) => `${i + 1}º aviso`, add: "Pôr mais um aviso" },
      { id: "GATEWAY_TEST_HOURS", name: "Validade do teste", text: "Depois disso, é preciso testar de novo antes de ligar." },
      { id: "GATEWAY_OLD_DAYS", name: "Dados antigos ainda recebem avisos", text: "Trocou os dados da Efí? Os antigos ainda escutam por este tempo, para nenhum pagamento se perder." },
    ] },
  ],
  funcoes: [
    { title: "Quem escolhe o valor", rules: [
      { id: "RATE_KIND", name: "Valor da hora", text: "Vale para todas as funções. Dentro de cada uma, dá para fazer diferente.", example: (v) => ({ fixo: "A empresa paga o valor da função. Não muda para mais nem para menos.", minimo: "A empresa pode pagar mais do que o valor da função, nunca menos.", sugerido: "A empresa vê o valor da função como sugestão e escolhe o dela." })[v] },
      { id: "RATE_MIN", name: "Nunca menos que", text: "O menor valor por hora que a empresa pode escolher.", start: 15, show: (a) => a.RATE_KIND !== "fixo", max: (a) => a.RATE_MAX || undefined },
      { id: "RATE_MAX", name: "Nunca mais que", text: "O maior valor por hora que a empresa pode escolher.", start: 60, show: (a) => a.RATE_KIND !== "fixo", min: (a) => a.RATE_MIN || undefined },
    ] },
    { title: "Funções", rules: [{ id: "ROLES", own: true }] },
  ],
  missoes: [
    { title: "Publicar uma missão", rules: [
      { id: "HOURS_MIN", name: "Duração mínima", text: "A menor missão que a empresa pode publicar.", max: (a) => a.HOURS_MAX },
      { id: "HOURS_MAX", name: "Duração máxima", text: "A maior missão que a empresa pode publicar.", min: (a) => a.HOURS_MIN, example: (v) => (v > 8 ? `Começou às 8h? Pode ir até ${v + 8 >= 24 ? `${h((v + 8) % 24)} do dia seguinte` : horaDe(8 + v)}. Acima de 8 horas, confirme com o advogado.` : `Começou às 8h? Pode ir até ${horaDe(8 + v)}.`) },
      { id: "SEATS_MAX", name: "Lugares por missão", text: "O máximo de pessoas em uma missão só." },
      { id: "MONTHS_AHEAD", name: "Publicar com antecedência", text: "Até quantos meses à frente a empresa pode marcar." },
      { id: "BOOK_AHEAD", name: "Quando abre para reservar", text: "Antes disso, a missão existe, mas ninguém reserva.", example: (v) => `Abre ${dias(v)} antes do dia da missão.` },
      { id: "MIN_RATING", name: "Nota que a loja pode pedir", text: "As opções que aparecem ao publicar. “Sem nota mínima” está sempre lá.", each: (i) => `${i}ª opção`, base: () => "Sem nota mínima", add: "Pôr mais uma nota" },
      { id: "SEAT_WARN", name: "Aviso de lugar vazio", text: "Quanto tempo antes a loja é avisada de que ainda falta gente." },
      { id: "NEAR_KM", name: "Missão perto", text: "Até esta distância, a pessoa recebe o aviso “Missão perto de você”." },
      { id: "RATE_ASK_DAYS", name: "Pedir nota no Início", text: "Por estes dias depois da missão, o Início pede a nota da loja. Com 0, não pede." },
    ] },
    { title: "Entrada e saída", rules: [
      { id: "CHECKIN_FROM", name: "Chegar antes", text: "Quanto tempo antes do início dá para fazer check-in.", example: (v) => (v ? `Missão às 14h: o check-in abre às ${horaDe(14 - v)}.` : "Missão às 14h: o check-in abre às 14h.") },
      { id: "CHECKOUT_UNTIL", name: "Sair depois", text: "Até quando o check-out ainda vale. Depois, a pessoa informa os horários e a loja confere.", example: (v) => `Missão até as 18h: o check-out vale até as ${horaDe(18 + v)}.` },
      { id: "TOLERANCE", name: "Tolerância", text: "Uma diferença deste tamanho não muda o valor.", example: (v) => (v ? `Chegou ${horas(v)} depois? Recebe o combinado inteiro.` : "Cada minuto conta para o valor.") },
      { id: "EXTRA_MAX", name: "Tempo a mais", text: "Quanto a loja pode pedir além do combinado. A pessoa decide se fica." },
    ] },
    { title: "Adicionais", text: "O quanto a empresa pode pagar a mais por hora. Ela decide; a tela só sugere.", rules: [
      { id: "BONUS", name: "Opções de adicional", text: "As que aparecem ao publicar. “Sem adicional” está sempre lá.", each: (i) => `${i}ª opção`, base: () => "Sem adicional", add: "Pôr mais um adicional" },
      { id: "NIGHT_FROM", name: "A noite começa às", text: "Dali em diante, a tela sugere o adicional da noite.", hour: true },
      { id: "NIGHT_TO", name: "A noite termina às", text: "Missão que começa antes desta hora ainda é de noite.", hour: true },
      { id: "NIGHT_BONUS", name: "Sugestão para a noite", text: "", example: sugerido },
      { id: "SUNDAY_BONUS", name: "Sugestão para domingo", text: "", example: sugerido },
      { id: "HOLIDAY_BONUS", name: "Sugestão para feriado", text: "", example: sugerido },
      { id: "OPTIONAL_BONUS", name: "Sugestão para ponto facultativo", text: "", example: sugerido },
    ] },
  ],
  presenca: [
    { title: "Confirmar que vai", rules: [
      { id: "CONFIRM_FROM", name: "Quando abre", text: "A partir daí, a pessoa já pode confirmar.", min: (a) => a.CONFIRM_UNTIL + 1, example: (v) => (v > 38 ? `Abre ${antes(v)}.` : `Missão às 14h: abre às ${horaDe(14 - v)}${v > 14 ? " do dia anterior" : ""}.`) },
      { id: "CONFIRM_UNTIL", name: "Quando fecha", text: "Sem confirmar até aqui, a pessoa perde o lugar e a missão volta para a lista.", max: (a) => a.CONFIRM_FROM - 1, example: (v) => `Fecha ${antes(v)}.` },
      { id: "PAUSE_UNCONFIRMED", name: "Suspensão de quem não confirma", text: "Por quanto tempo a pessoa fica sem reservar. Não conta como falta.", start: 24, example: (v) => (v ? `Fica ${horas(v)} sem reservar.` : "Só perde o lugar. Pode reservar outra na hora.") },
    ] },
    { title: "Cancelar e atrasar", rules: [
      { id: "CANCEL_UNTIL", name: "Cancelar sem falta", text: "Até quando dá para desistir sem contar como falta.", example: (v) => `A pessoa cancela até ${antes(v)}. Depois, conta como falta.` },
      { id: "DELAYS", name: "Tempos de atraso", text: "As opções de “Vou me atrasar”. A loja recebe na hora.", each: (i) => `${i + 1}ª opção`, add: "Pôr mais uma opção" },
    ] },
    { title: "Faltas", rules: [
      { id: "PAUSE_DAYS", name: "Suspensão por falta", text: "Quem falta fica um tempo sem reservar. A última vale também para as faltas seguintes.", each: (i) => `${i + 1}ª falta`, add: "Pôr mais uma falta", example: (v) => `Na primeira falta, ${suspensao(v[0])} sem reservar${v.length > 1 ? `; da ${v.length}ª em diante, ${suspensao(v.at(-1))}` : ""}.` },
      { id: "PAUSE_NO_ADVANCE", name: "Suspensão trava a antecipação", text: "Ligado, quem está suspenso por falta não antecipa dinheiro. O Pix da semana sai do mesmo jeito." },
      { id: "ABSENCE_WINDOW", name: "Tempo para a conta zerar", text: "Sem faltar por este tempo, a pessoa volta ao começo.", example: (v) => `${dias(v)} sem faltar e a próxima falta conta como a primeira.` },
      { id: "UNDO_ABSENCE", name: "Prazo para a loja desfazer", text: "Marcou falta por engano? A loja desfaz sozinha até aqui. Depois, só com você." },
    ] },
  ],
  seguidas: [
    { text: "Muitas missões seguidas no mesmo lugar podem parecer emprego. Este limite ajuda a evitar isso. Confirme os números com o advogado.", rules: [
      { id: "ROW_MAX", name: "Limite de missões seguidas", text: "Quantas a mesma pessoa pode fazer no mesmo lugar, uma atrás da outra.", start: 3, example: (v, a) => (v ? `Depois de ${missoes(v)} ${a.ROW_SCOPE === "empresa" ? "na mesma empresa" : "na mesma loja"}, ela espera ${folga(a.ROW_REST)} para voltar.` : "Sem limite: a pessoa pode voltar quantas vezes quiser.") },
      { id: "ROW_SCOPE", name: "O que é o mesmo lugar", text: "Conta só a loja ou todas as lojas da empresa.", show: (a) => a.ROW_MAX > 0, options: [["unidade", "Só a loja"], ["empresa", "A empresa toda"]] },
      { id: "ROW_REST", name: "Pausa", text: "Dias inteiros sem missão ali para a conta recomeçar.", show: (a) => a.ROW_MAX > 0 },
    ] },
  ],
  documentos: [
    { title: "Prazos do cadastro", rules: [
      { id: "PROOF_DAYS", name: "Responder a carteira de trabalho", text: "O prazo que a pessoa vê ao enviar a carteira." },
      { id: "INVITE_DAYS", name: "Aceitar um convite", text: "Quanto tempo o gestor convidado pela empresa tem para entrar." },
    ] },
    { title: "Conta em verificação", text: "Quando você marca que um documento precisa ser verificado. A pessoa e a empresa nunca leem o motivo.", rules: [
      { id: "FRAUD_BLOCKS_ACCOUNT", name: "Pausar as reservas da pessoa", text: "Ligado, ela não reserva nada até você decidir. Desligado, fica sem a função daquele documento." },
      { id: "FRAUD_BLOCKS_COMPANY", name: "Pausar as publicações da empresa", text: "Ligado, ela não publica até você decidir. O que já está marcado e os pagamentos continuam." },
      { id: "PROXY_NEEDS_PAPER", name: "Esperar a procuração", text: "Ligado, quem abriu a conta com procuração só publica depois que você aprovar o papel." },
    ] },
  ],
  arquivos: [
    { title: "Quando a pessoa exclui a conta", text: "O advogado diz o prazo; aqui você só liga e escolhe. Mudar pede novo aceite dos termos.", rules: [
      { id: "PAPERS_KEEP", name: "Guardar os documentos", text: "RG, selfie e carteira de trabalho. A foto do perfil sai sempre na hora.", start: 6, example: (v) => (v ? `Ficam guardados por ${unitText(v, "meses")}, só para pedido oficial, e depois são apagados sozinhos.` : "Apagados na hora.") },
      { id: "ACCESS_KEEP", name: "Guardar os registros de acesso", text: "De onde e quando a pessoa entrou. A lei pede pelo menos 6 meses." },
    ] },
    { title: "Quando a empresa encerra", rules: [
      { id: "CONTRACT_KEEP", name: "Apagar o contrato e a procuração", text: "Logo e conversas saem na hora. Missões e faturas ficam. Mudar pede novo aceite dos termos.", start: 60, example: (v) => (v ? `Apagados ${unitText(v, "meses")} depois do encerramento.` : "Ficam guardados, sem prazo para sair.") },
    ] },
    { title: "Enquanto a conta existe", rules: [
      { id: "DRAFT_DAYS", name: "Cadastro pela metade", text: "Quem começou e não terminou tem os dados apagados depois deste tempo." },
      { id: "USAGE_KEEP", name: "Guardar os dados de uso", text: "Quantas vezes cada tela foi aberta, sem dizer por quem. Só conta quem aceitou ajudar." },
    ] },
    { title: "Tamanho e quantidade", text: "Quanto maior, mais espaço ocupa e mais demora para enviar no celular.", rules: [
      { id: "FILE_MB", name: "Maior documento", text: "RG, contrato, carteira de trabalho e os outros do cadastro." },
      { id: "ATTACH_MB", name: "Maior anexo do suporte", text: "Vale para PDF. A foto é diminuída no próprio aparelho." },
      { id: "ATTACH_EACH", name: "Anexos por mensagem", text: "Quantos cabem em cada mensagem do suporte." },
    ] },
  ],
  cursos: [
    { title: "Aulas em vídeo", text: "Vale para os vídeos que você põe nos cursos do aplicativo.", rules: [
      { id: "COURSE_VIDEO_WHOLE", name: "Assistir até o fim", text: "Ligado, a pessoa só conclui a aula depois que o vídeo termina." },
      { id: "COURSE_VIDEO_MB", name: "Maior vídeo", text: "Vídeo grande ocupa mais espaço e gasta mais internet de quem assiste." },
    ] },
    { title: "Cursos presenciais", text: "Para tirar os cursos do aplicativo, use Partes ligadas e desligadas. As turmas ficam na página Cursos.", rules: [
      { id: "CLASS_SEATS", name: "Lugares por turma", text: "Com quantos uma turma nova começa. Em cada turma dá para mudar." },
      { id: "CLASS_CANCEL_UNTIL", name: "Desistir da turma", text: "Até quando a pessoa cancela e libera o lugar para outra.", example: (v) => (v ? `Cancela até ${horas(v)} antes do começo.` : "Cancela até a turma começar.") },
      { id: "CHECKING_JOINS_CLASS", name: "Conta em verificação pode entrar", text: "Desligado, a pessoa só se inscreve depois que você decidir. Quem já está inscrito fica." },
    ] },
  ],
  seguro: [
    { title: "Quando cobre", text: "Siga o que está escrito na apólice. Sem seguro contratado, deixe como está.", rules: [
      { id: "COVER_BEFORE", name: "Vale antes da missão", text: "Para cobrir o caminho de ida." },
      { id: "COVER_AFTER", name: "Vale depois da missão", text: "Para cobrir o caminho de volta." },
    ] },
  ],
  pontuacao: [
    { title: "Pontuação de 0 a 100", rules: [
      { id: "FIRST_SCORE", name: "Conta nova começa com", text: "Antes da primeira missão." },
      { id: "WEIGHT_RATING", own: true }, { id: "WEIGHT_PRESENCE", own: true }, { id: "WEIGHT_DONE", own: true },
      { id: "VETERAN", name: "Experiência completa", text: "Com quantas missões feitas a pessoa ganha todos os pontos da experiência." },
      { id: "SCORE_FOR", name: "Mudança nos pontos vale para", text: "Todo mundo muda na hora, ou só conta nas missões novas.", options: [["todos", "Todos"], ["novas", "Missões novas"]] },
    ] },
    { title: "Conquista Confiança", text: "Abre missões que pedem confiança, como Inventário.", rules: [
      { id: "TRUST_RATING", name: "Nota mínima", text: "" }, { id: "TRUST_DONE", name: "Missões feitas", text: "" },
    ] },
    { title: "Conquista Pontual", text: "Abre missões que pedem pontualidade.", rules: [
      { id: "PUNCTUAL_RATE", name: "Presença mínima", text: "", example: (v) => (v === 100 ? "Nenhuma falta." : `De cada 100 missões, pode faltar em ${100 - v}.`) }, { id: "PUNCTUAL_DONE", name: "Missões feitas", text: "" },
    ] },
    { title: "Metas do perfil", text: "Cada meta vira uma conquista. Quem já ganhou não perde.", rules: [
      { id: "GOAL_DONE", name: "Missões feitas", text: "Cinco conquistas, da mais fácil à mais difícil.", each: (i) => `${i + 1}ª conquista` },
      { id: "GOAL_ROLES", name: "Funções diferentes", text: "" }, { id: "GOAL_PAYOUTS", name: "Pix recebidos", text: "" }, { id: "GOAL_RATING", name: "Nota de Muito bem avaliado", text: "" },
      { id: "GOAL_FIVES", name: "Avaliações com cinco estrelas", text: "Duas conquistas.", each: (i) => `${i + 1}ª conquista` },
      { id: "GOAL_COURSES", name: "Cursos concluídos", text: "Duas conquistas.", each: (i) => `${i + 1}ª conquista` },
    ] },
  ],
  avisos: [{ title: "Camiseta", rules: [{ id: "SHIRT_REMIND", name: "Lembrar antes da missão", text: "Quem reservou e ainda não recebeu a camiseta é avisado com esta antecedência." }] }, { title: "Aviso atrasado", rules: [{ id: "NOTICE_HOURS", name: "Ainda vale enviar por", text: "Se um aviso ficou preso, depois deste tempo ele não vai mais ao celular nem ao e-mail." }] }],
  textos: [{ title: "Novo aceite", rules: [{ id: "OWNER_NEEDS_ACCEPT", name: "Trocar a empresa pede novo aceite", text: "Ligado, todo mundo aceita os termos de novo quando a razão social ou o CNPJ mudar. Confirme com o advogado antes de desligar." }] }],
  prazos: [{ title: "Segurança do painel", rules: [{ id: "TEAM_SESSION_HOURS", name: "Entrar de novo depois de", text: "Sem usar o painel por este tempo, a senha e o código são pedidos outra vez.", example: () => "Mesmo usando todo dia, a entrada vale no máximo 7 dias." }] }],
  partes: [
    { title: "Dinheiro", rules: [{ id: "ADVANCE", name: "Receber antes", text: "Desligado, o botão Antecipar some para quem trabalha. O que já foi pedido é pago." }] },
    { title: "Cursos", rules: [
      { id: "COURSES", name: "Cursos", text: "Desligado, some para quem trabalha. Só dá para desligar se nenhuma função pedir curso." },
      { id: "CLASSES", name: "Cursos presenciais", text: "Desligado, ninguém se inscreve em turma nova. As marcadas acontecem." },
    ] },
    { title: "Para quem trabalha", rules: [
      { id: "COMMUNITY", name: "Comunidade", text: "Desligada, o atalho some e ninguém publica. Quem já participou ainda lê, apaga e sai." },
      { id: "SHIRT", name: "Camiseta", text: "Desligada, ninguém faz pedido novo. Os já feitos seguem até a entrega." },
      { id: "SHIRT_REQUIRED", name: "Camiseta obrigatória", text: "Ligado, só faz o check-in quem já recebeu a camiseta. Quem marca é você, em Camisetas ou na ficha da pessoa. Vale para as reservas novas." },
      { id: "SHIRT_TO_BOOK", name: "Camiseta para reservar", text: "Ligado, quem ainda não tem a camiseta não reserva. Desligado, reserva, e ela só é pedida no check-in." },
      { id: "INSURANCE", name: "Seguro", text: "Desligado, a tela some. Quem tem missão marcada antes ainda pode registrar um acidente." },
    ] },
    { title: "Localização na missão", text: "Você vê onde a pessoa está em Missões, abrindo a missão. A loja não vê.", rules: [
      { id: "PLACE", name: "Ver onde a pessoa está", text: "Do check-in ao check-out, enquanto o aplicativo estiver aberto na tela dela." },
      { id: "PLACE_REQUIRED", name: "Obrigatória no check-in", text: "Ligado, quem não liberar a localização não faz o check-in. Vale para as reservas novas." },
      { id: "PLACE_EVERY", name: "Atualizar a cada", text: "Menos tempo gasta mais bateria do celular da pessoa." },
      { id: "PLACE_KEEP", name: "Apagar depois de", text: "Passado este prazo, ninguém vê mais onde a pessoa estava." },
    ] },
    { title: "Valor e prazo da camiseta", text: "A pessoa paga por Pix e envia o comprovante. Você confere em Camisetas. Os pedidos já feitos não mudam.", rules: [
      { id: "SHIRT_PRICE", name: "Valor da camiseta", text: "Com 0, a camiseta é de graça." },
      { id: "SHIRT_DELIVERY", name: "Entrega em casa", text: "Somado ao valor de quem pede para receber em casa." },
      { id: "SHIRT_DAYS_FROM", name: "Chega em, no mínimo", text: "Contado a partir do Pix confirmado.", max: (a) => a.SHIRT_DAYS_TO },
      { id: "SHIRT_DAYS_TO", name: "Chega em, no máximo", text: "A pessoa lê este prazo antes de pagar.", min: (a) => a.SHIRT_DAYS_FROM },
    ] },
  ],
};
function horaDe(v) { const m = (((Math.round(v * 60) % 1440) + 1440) % 1440), min = m % 60; return `${Math.floor(m / 60)}h${min ? String(min).padStart(2, "0") : ""}`; }
/** [{ topic, id }], para a busca e para o teste. */
export const PLACED = Object.entries(RULE_TOPICS).flatMap(([topic, groups]) => groups.flatMap((g) => g.rules.map((r) => ({ topic, ...r }))));
