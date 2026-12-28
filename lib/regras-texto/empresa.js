/**
 * As regras de quem contrata. Igual nos dois lados: FRONT/lib/regras-texto e API/src/config/regras-texto. Mudou aqui, muda lá.
 * `r` traz os números que valem agora; EXCEPTIONS, as funções com regra própria; FEE_NAME, o nome da taxa no painel; FEE_EXAMPLE é [valor da pessoa, taxa, total], já calculado por quem chama. COURSES false: não fala de curso.
 */
import { conta, dias, entre, folga, horas, horasCurtas, janela, porcento, reais, seguidas, suspensao } from "./escrever.js";
import { funcoesComRegra } from "./mudancas.js";

/** Quem decide o valor da hora, com o piso e o teto que valem agora. */
function valorDaHora({ RATE_KIND, RATE_MIN, RATE_MAX, BONUS }) {
  const teto = RATE_MAX ? ` O máximo é ${reais(RATE_MAX)}.` : "";
  const soma = BONUS?.some((n) => n > 0) === false ? "" : " O adicional soma por cima.";
  if (RATE_KIND === "minimo") return `O valor da função é o mínimo. Você pode pagar mais, nunca menos.${teto}${soma}`;
  if (RATE_KIND === "sugerido") return `O valor da função é uma sugestão, e você pode mudar.${RATE_MIN ? ` O mínimo é ${reais(RATE_MIN)}.` : ""}${teto}${soma}`;
  return `É o da função, igual para todas as empresas.${soma && " Para pagar mais, use o adicional."}`;
}

export default function empresa(r) {
  const [pessoa, taxa, total] = r.FEE_EXAMPLE;
  const rede = r.ROW_SCOPE === "empresa";
  // Sem taxa, a frase não fala dela. Descontada da pessoa, ela não soma nem volta à parte.
  const porCima = r.FEE_FROM !== "desconto_trabalhador", comTaxa = porCima && r.COMPANY_FEE > 0, comSaldo = r.BILLING ? "Com saldo, o" : "O";
  const nota = r.MIN_RATING?.some((n) => n > 0) === false ? "" : "nota mínima ou ";
  return [
    { id: "saldo", title: "Saldo e recarga", lead: r.BILLING ? "Dá para pagar antes, com saldo, ou depois, por fatura." : "A empresa paga antes, com saldo. Publicar separa o valor.", words: "pagar pix recarregar dinheiro unidade fatura",
      art: { kind: "caminho", steps: [["Você pede a recarga", "Escolhe o valor e a unidade."], ["Paga ao Ponto União", r.TOPUP_PROOF ? "E manda o comprovante." : "E avisa que pagou."], ["Saldo liberado", "A nossa equipe confere e confirma."]] },
      points: [
        ["Cada unidade tem o seu", `A recarga mínima é de ${reais(r.TOPUP_MIN)}. Depois de pedir, você tem ${dias(r.TOPUP_DAYS)} para pagar.`],
        ["Quando acaba", `${r.BILLING ? "Quem paga com saldo não publica sem ele." : "Sem saldo não dá para publicar."} O que já foi publicado continua valendo.`],
        ["O que não for usado volta", "Lugar vazio, falta e hora não trabalhada voltam para o saldo da unidade."],
      ], link: { href: "/empresa/faturas", name: "Ver saldo" } },
    { id: "taxa", title: r.COMPANY_FEE ? `Taxa de ${porcento(r.COMPANY_FEE)}` : "Taxa", lead: r.COMPANY_FEE ? `${porCima ? "Entra por cima" : "Sai"} do valor da pessoa, em cada missão.` : "Hoje não há taxa por missão.", words: "custo percentual quanto custa preço total",
      art: { kind: "conta", title: "Exemplo com uma pessoa", lines: [[porCima ? "A pessoa recebe" : "Valor da missão", reais(pessoa)], [r.COMPANY_FEE ? `Taxa de ${porcento(r.COMPANY_FEE)}` : "Taxa", `${taxa ? (porCima ? "+ " : "− ") : ""}${reais(taxa)}`]], total: porCima ? ["Você paga", reais(total)] : ["A pessoa recebe", reais(pessoa - taxa)] },
      points: [
        ["Aparece antes de publicar", "Você vê o valor das pessoas, a taxa e o total."],
        ["Acompanha as horas", "Hora extra, saída antes da hora e falta mudam a taxa junto."],
        porCima ? ["Não sai do valor da pessoa", "Quem trabalha recebe o valor inteiro que aparece na missão."] : ["Sai do valor da pessoa", "Você paga o valor da missão, sem nada por cima."],
      ], link: { href: "/empresa/faturas", name: "Ver saldo" } },
    { id: "publicar", title: "Publicar", lead: `Publique quando quiser. As reservas abrem ${dias(r.BOOK_AHEAD)} antes.`, words: "quando abre reserva lugares antecedência requisitos nota mínima valor hora preço tabela piso teto",
      art: { kind: "semana", days: r.BOOK_AHEAD, open: "Já aceita reservas", closed: "Só publicada" },
      points: [
        ["Com antecedência", `Dá para publicar até ${conta(r.MONTHS_AHEAD, "mês", "meses")} à frente. Cada missão mostra o dia em que abre.`],
        ["O que você define", `Função, unidade, dia, ${r.HOURS_MIN === r.HOURS_MAX ? "" : `${horas(r.HOURS_MIN)} a `}${horas(r.HOURS_MAX)} de trabalho e até ${conta(r.SEATS_MAX, "lugar", "lugares")}.`],
        ["Valor da hora", valorDaHora(r)],
        ["Requisitos", `Você pode pedir ${r.COURSES === false ? "" : "curso, "}${nota}uma conquista. Precisa ter relação com o trabalho.`],
      ], link: { href: "/empresa/nova", name: "Publicar missão" } },
    funcoesComRegra("empresa", r.EXCEPTIONS, { href: "/empresa/nova", name: "Publicar missão" }, r.FEE_NAME),
    { id: "presenca", title: "Confirmação de presença", lead: `Quem reservou confirma ${entre(r.CONFIRM_FROM, r.CONFIRM_UNTIL)} antes.`, words: "quem vem perder lugar reabre cancelou reserva",
      art: { kind: "linha", marks: [`${horasCurtas(r.CONFIRM_FROM)} antes`, `${horasCurtas(r.CONFIRM_UNTIL)} antes`, "Início"], zones: ["A pessoa confirma", "Quem vem está certo"], good: 0 },
      points: [
        ["Quem não confirma perde o lugar", "A missão reabre sozinha, e outra pessoa pode reservar."],
        ["Se a pessoa cancelar", `Ela pode desistir até ${r.CANCEL_UNTIL ? `${horas(r.CANCEL_UNTIL)} antes` : "a hora do início"}. O lugar também reabre.`],
      ], link: { href: "/empresa/missoes", name: "Ver missões" } },
    { id: "horas", title: "Confirmar horas", lead: "Você paga pelo tempo trabalhado, do check-in ao check-out.", words: "conferir check-in check-out atraso tolerância qr code",
      art: { kind: "linha", marks: [r.CHECKIN_FROM ? `${horasCurtas(r.CHECKIN_FROM)} antes` : "Antes", "Início", "Fim"], zones: [r.CHECKIN_FROM ? "Entrada aberta" : "Entrada fechada", "Tempo que conta"], good: 1 },
      points: [
        ["Na chegada", "A pessoa lê o QR Code da loja. Se falhar, a sua equipe libera a entrada."],
        ["Diferença pequena", r.TOLERANCE ? `Até ${horas(r.TOLERANCE)} não muda o valor. Passou disso, contam os minutos trabalhados.` : "Contam os minutos trabalhados, dentro do horário combinado."],
        ["Depois da missão", "Confira e confirme as horas. É o que libera o valor de quem trabalhou."],
        ["Não concorda?", "Informe outro horário. A pessoa responde e, se não houver acordo, a nossa equipe revisa."],
      ], link: { href: "/empresa/missoes?aba=conferir", name: "Ver o que falta conferir" } },
    { id: "falta", title: "Falta", lead: `Quem falta não é cobrado. ${comSaldo} valor ${comTaxa ? "e a taxa voltam" : "volta"} para o saldo.`, words: "não veio faltou suspensão desfazer entrada negada",
      art: { kind: "degraus", title: "Tempo sem reservar", steps: r.PAUSE_DAYS.map((n, i) => [`${i + 1}ª falta`, suspensao(n), n]) },
      points: [
        ["Quando registrar", "Depois da hora de começar. Se a pessoa avisou que vai atrasar, espere até a hora que ela disse."],
        ["Para quem falta", `${r.PAUSE_DAYS.length > 1 ? `A suspensão aumenta com as faltas ${janela(r.ABSENCE_WINDOW)}` : "As reservas ficam suspensas"}. A pessoa pode se justificar.`],
        ["Marcou por engano?", `${r.UNDO_ABSENCE ? `Desfaça em até ${horas(r.UNDO_ABSENCE)}. Depois, só pelo suporte.` : "Peça ao suporte para desfazer."} A suspensão da pessoa sai, e o valor é cobrado do saldo de novo.`],
        ["Veio e não entrou?", "Se você confirmar que a pessoa veio, não é falta, e o valor também volta."],
      ], link: { href: "/empresa/missoes", name: "Ver missões" } },
    { id: "cancelar", title: "Cancelar a missão", lead: `Antes do início, dá para cancelar. ${comSaldo} ${r.BILLING ? "valor" : "saldo"} volta inteiro${comTaxa ? ", com a taxa" : ""}.`, words: "cancelamento estorno devolver saldo desistir",
      art: { kind: "caminho", steps: [["Você cancela", "Antes da hora de começar."], ["A equipe é avisada", "Quem reservou recebe um aviso."], ["O saldo volta", "Para a mesma unidade."]] },
      points: [
        ["Depois que começou", "Não dá mais para cancelar. Se alguém já entrou na loja, também não."],
        ["Precisa de menos gente?", "Tire só os lugares livres. O valor deles volta."],
        ["Avise cedo", "A pessoa separou o dia para a sua loja."],
      ], link: { href: "/empresa/missoes", name: "Ver missões" } },
    { id: "hora-extra", title: "Hora extra", lead: `Peça até ${horas(r.EXTRA_MAX)} a mais. A pessoa decide se fica.`, words: "mais tempo ficar além do horário adicional",
      art: { kind: "caminho", steps: [["Você pede", "Durante a missão."], ["A pessoa responde", "Ela pode dizer não."], ["O tempo entra na conta", "Só se ela aceitar."]] },
      points: [
        ["Um pedido por pessoa", "Em cada missão, dá para pedir uma vez a cada pessoa."],
        ["A pessoa não tem disponibilidade?", "O pedido não sai. Ela não pode ficar além do horário nesse dia."],
        ["Quanto custa", `O valor da hora combinada${comTaxa ? ", mais a taxa" : ""}. ${r.BILLING ? "Quem paga com saldo precisa ter o bastante na unidade." : "O saldo da unidade precisa cobrir."}`],
      ], link: { href: "/empresa/missoes", name: "Ver missões" } },
    r.ROW_MAX > 0 && { id: "seguidas", title: "Missões seguidas", lead: `A mesma pessoa faz no máximo ${seguidas(r.ROW_MAX)} ${rede ? "na sua empresa" : "em cada unidade"}.`, words: "limite sequência vínculo repetir mesma pessoa",
      art: { kind: "seguidas", max: r.ROW_MAX, rest: r.ROW_REST, stop: "Espere", free: `${dias(r.ROW_REST)} sem missão ali` },
      points: [
        ["Por que existe", "Missão é trabalho avulso. Repetir demais a mesma pessoa pode parecer emprego e trazer risco para a empresa."],
        ["Como recomeça", `Depois de ${folga(r.ROW_REST)} sem missão ${rede ? "em nenhuma unidade" : "na unidade"}, a pessoa pode reservar ali de novo.`],
        ["Vale sozinho", "O aplicativo não deixa a pessoa reservar além do limite. Você não precisa controlar."],
      ], link: { href: "/empresa/missoes", name: "Ver missões" } },
    { id: "avaliacao", title: "Avaliação", lead: "Dê uma nota de 1 a 5 depois da missão.", words: "nota estrelas comentário favoritos bloquear não receber",
      art: { kind: "lados", sides: [["Avalie", ["Pontualidade", "Cuidado com a tarefa", "Respeito com a equipe"]], ["Deixe de fora", ["Aparência", "Vida pessoal", "Opiniões"]]] },
      points: [
        ["Outras lojas veem", "A nota e o comentário ajudam a escolher. Seja justo: a pessoa pode contestar."],
        ["Não quer receber de novo?", "Você pode deixar de receber uma pessoa. Isso não pode servir para discriminar."],
      ], link: { href: "/empresa/missoes", name: "Ver missões" } },
    { id: "gestores", title: "Papéis dos gestores", lead: "Cada pessoa faz só o que o papel dela permite.", words: "acesso responsável gerente financeiro permissão convite equipe",
      art: { kind: "papeis", powers: [["publicar", "Publicar missões"], ["horas", "Confirmar horas"], ["avaliar", "Avaliar"], ["dinheiro", "Cuidar do saldo"], ["pessoas", "Convidar gestores"]], roles: r.ROLES },
      points: [
        ["Uma unidade ou todas", "O gestor de uma unidade vê só o que é dela."],
        ["Quem responde pela conta", "O Responsável aceita os termos e muda os dados da empresa."],
        ["Convite", `Vale por ${dias(r.INVITE_DAYS)}. O convite já enviado mantém o prazo que tinha.`],
        ["Sair da empresa", "Um gestor pode remover o próprio acesso. O último Responsável não pode: antes, a empresa precisa de outro."],
        ["Histórico", "O que a pessoa publicou e confirmou continua no nome dela."],
      ], link: { href: "/empresa/conta", name: "Ver a conta" } },
  ].filter(Boolean);
}
