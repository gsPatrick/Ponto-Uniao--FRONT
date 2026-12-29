/**
 * As regras de quem trabalha. Igual nos dois lados: FRONT/lib/regras-texto e API/src/config/regras-texto. Mudou aqui, muda lá.
 * `r` traz os números que valem agora. Nunca cite aqui o que a empresa paga ao Ponto União.
 * art é o desenho: `kind` escolhe qual, o resto são os dados dele.
 */
import { conta, dias, diaDaSemana, entre, folga, horas, horasCurtas, janela, pixNoFeriado, porcento, prazo, reais, seguidas, suspensao } from "./escrever.js";
import { funcoesComRegra } from "./mudancas.js";

const EXEMPLO = 100;

export default function autonomo(r) {
  const taxa = Math.round(EXEMPLO * r.ADVANCE_FEE) / 100;
  const pix = diaDaSemana(r.PAYOUT_DAY);
  const rede = r.ROW_SCOPE === "empresa";
  // Parte desligada some do texto. Sem a regra, vale ligada.
  const antecipa = r.ADVANCE !== false, curso = r.COURSES !== false, turma = r.CLASSES !== false, aprende = curso || turma;
  const loja = rede ? "na mesma empresa" : "na mesma loja";
  return [
    { id: "reservar", title: "Reservar", lead: `Você vê e reserva missões de hoje até ${dias(r.BOOK_AHEAD)} à frente.`, words: "lugar choque horário janela agenda",
      art: { kind: "semana", days: r.BOOK_AHEAD, open: "Dá para reservar", closed: "Ainda não" },
      points: [
        ["A escolha é sua", "Função, loja, horário e valor aparecem antes. Não reservar não traz punição."],
        ["Um horário, uma missão", "Missão no mesmo horário de outra que você já reservou não aparece como disponível."],
        ["Quem reserva primeiro fica", "O lugar é seu assim que a reserva termina."],
      ], link: { href: "/autonomo/missoes", name: "Ver missões" } },
    r.ROW_MAX > 0 && { id: "seguidas", title: "Missões seguidas", lead: `São no máximo ${seguidas(r.ROW_MAX)} ${loja}.`, words: "sequência unidade limite repetir vínculo",
      art: { kind: "seguidas", max: r.ROW_MAX, rest: r.ROW_REST, stop: "Espere", free: `${dias(r.ROW_REST)} sem missão ali` },
      points: [
        ["Como conta", `São seguidas as missões ${rede ? "em qualquer loja da mesma empresa" : "na mesma unidade"} sem ${folga(r.ROW_REST)} de pausa entre elas. Entram as reservadas e as já feitas.`],
        ["Como recomeça", `Depois de ${folga(r.ROW_REST)} sem missão ${rede ? "naquela empresa" : "naquela unidade"}, a conta volta ao zero.`],
        ["Enquanto isso", `Você pode reservar em ${rede ? "lojas de outras empresas" : "outras lojas"}. Cancelamento e falta não entram na conta.`],
        ["Por que existe", "Cada missão é um trabalho avulso. O limite evita que um só lugar ocupe toda a sua agenda."],
      ], link: { href: "/autonomo/missoes", name: "Ver outras lojas" } },
    funcoesComRegra("autonomo", r.EXCEPTIONS, { href: "/autonomo/missoes", name: "Ver missões" }),
    { id: "confirmar", title: "Confirmar presença", lead: `Confirme ${entre(r.CONFIRM_FROM, r.CONFIRM_UNTIL)} antes do início.`, words: "confirmação prazo perder lugar",
      art: { kind: "linha", marks: [`${horasCurtas(r.CONFIRM_FROM)} antes`, `${horasCurtas(r.CONFIRM_UNTIL)} antes`, "Início"], zones: ["Confirme aqui", "Lugar perdido"], good: 0 },
      points: [
        ["Se você não confirmar", `Você perde o lugar, e a missão volta para a lista.${r.PAUSE_UNCONFIRMED ? ` Fica ${horas(r.PAUSE_UNCONFIRMED)} sem poder reservar.` : ""} Não conta como falta.`],
        ["Reservou em cima da hora?", `Com menos de ${horas(r.CONFIRM_FROM)} para o início, a presença já fica confirmada.`],
      ], link: { href: "/autonomo/missoes?aba=minhas", name: "Ver minhas missões" } },
    { id: "cancelar", title: "Cancelar", lead: `Cancele até ${r.CANCEL_UNTIL ? `${horas(r.CANCEL_UNTIL)} antes` : "a hora do início"}, sem levar falta.`, words: "desistir cancelamento não posso ir",
      art: { kind: "linha", marks: r.CANCEL_UNTIL ? ["Reserva", `${horasCurtas(r.CANCEL_UNTIL)} antes`, "Início"] : ["Reserva", "Início", "Fim"], zones: ["Pode cancelar", "Não dá mais"], good: 0 },
      points: [
        ["O lugar volta para a lista", "Outra pessoa pode reservar. Cancele assim que souber."],
        ["Passou do prazo?", "Não dá mais para cancelar pelo aplicativo. Avise a loja: quem não vai leva falta."],
        ["Se a loja cancelar", "Você recebe um aviso, e nada conta contra você."],
      ], link: { href: "/autonomo/missoes?aba=minhas", name: "Ver minhas missões" } },
    { id: "entrada-e-saida", title: "Entrada, saída e atraso", lead: "O valor conta do check-in ao check-out.", words: "check-in check-out qr code atraso tolerância hora extra esqueci negada barrada",
      art: { kind: "linha", marks: [r.CHECKIN_FROM ? `${horasCurtas(r.CHECKIN_FROM)} antes` : "Antes", "Início", "Fim"], zones: [r.CHECKIN_FROM ? "Entrada aberta" : "Entrada fechada", "Tempo que conta"], good: 1 },
      points: [
        ["Ao chegar e ao sair", `Leia o QR Code da loja ou digite o código. A entrada abre ${r.CHECKIN_FROM ? `${horas(r.CHECKIN_FROM)} antes` : "na hora do início"}.`],
        ...(r.SHIRT !== false && r.SHIRT_REQUIRED ? [["Camiseta", `Ela é obrigatória. ${r.SHIRT_TO_BOOK ? "Sem ela, você não reserva nem faz o check-in." : "O check-in só abre depois que a nossa equipe marca que você recebeu a sua."} Peça em Camiseta, no Perfil. ${r.SHIRT_PRICE ? `Ela custa ${reais(r.SHIRT_PRICE)}${r.SHIRT_DELIVERY ? `, mais ${reais(r.SHIRT_DELIVERY)} para receber em casa` : ""}, por Pix, e o` : "O"} prazo é de ${prazo(r.SHIRT_DAYS_FROM, r.SHIRT_DAYS_TO)}. Já tem uma? Envie uma foto usando.`]] : []),
        ["Atraso", `${r.TOLERANCE ? `Até ${horas(r.TOLERANCE)} não muda o valor. Passou disso, você` : "Você"} recebe pelos minutos trabalhados. Vai atrasar? Avise a loja pela missão.`],
        ["Esqueceu de registrar?", `A saída fica aberta até ${horas(r.CHECKOUT_UNTIL)} depois do fim. Passou disso, informe os horários. A loja confere, e o valor pode demorar mais.`],
        ["Hora extra", `A loja pode pedir até ${horas(r.EXTRA_MAX)} a mais. Você decide, e o tempo a mais é pago. Se você já tem compromisso no horário, o pedido não sai, e a loja não fica sabendo o motivo.`],
        ["Não deixaram você entrar?", "Avise pela missão. Se a loja confirmar que você veio, não conta como falta."],
      ], link: { href: "/autonomo", name: "Ir para o Início" } },
    { id: "falta", title: "Falta e suspensão", lead: "Faltar sem cancelar suspende as suas reservas.", words: `faltei no-show punição bloqueio justificar ${dias(r.ABSENCE_WINDOW)}`,
      art: { kind: "degraus", steps: r.PAUSE_DAYS.map((n, i) => [`${i + 1}ª falta`, suspensao(n), n]) },
      points: [
        ["Como soma", `Contam as faltas ${janela(r.ABSENCE_WINDOW)}. Ficou ${dias(r.ABSENCE_WINDOW)} sem faltar, a conta zera.`],
        ["Quando começa", "Na hora em que a falta é registrada. As missões que você já tinha reservado são liberadas para outras pessoas."],
        ["Foi engano da loja?", "A loja pode desfazer a falta. Avise a loja ou o suporte logo. A suspensão sai, e a sua pontuação volta."],
        ["Teve um motivo?", "Envie uma justificativa. A equipe analisa e pode retirar a suspensão."],
        ["Seus ganhos", `O que você já trabalhou continua sendo seu, e o Pix da semana sai normalmente.${r.PAUSE_NO_ADVANCE && r.ADVANCE !== false ? " Antecipar só volta quando a suspensão acabar." : ""}`],
      ], link: { href: "/autonomo/pausa", name: "Ver a minha situação" } },
    { id: "ganhos", title: "Ganhos e repasse", lead: `O Pix cai ${pix.todo}, com o que a loja já confirmou. ${pixNoFeriado(r.PAYOUT_HOLIDAY)}`, words: "pagamento dinheiro receber pix semana saldo disponível a confirmar",
      art: { kind: "caminho", steps: [["A confirmar", "Você saiu, e a loja confere as horas."], ["Disponível", "A loja confirmou."], ["No seu Pix", `${pix.no[0].toUpperCase()}${pix.no.slice(1)}${antecipa ? ", ou antes, se você antecipar" : ""}.`]] },
      points: [
        ["O que você recebe", "O valor por hora da missão, pelo tempo trabalhado, antes dos seus impostos."],
        ["Sua chave Pix", "Precisa ser de uma conta no seu nome. Sem chave, o valor espera. Com a conta desativada, só o suporte troca a chave, depois de confirmar que é você."],
        ["Valor em análise", "Se houver dúvida sobre uma missão, o valor dela espera a resposta. Você vê o motivo e pode contestar."],
      ], link: { href: "/autonomo/ganhos", name: "Ver ganhos" } },
    antecipa && { id: "antecipar", title: "Antecipar", lead: `Receba antes ${pix.do}, ${r.ADVANCE_FEE ? `com uma taxa de ${porcento(r.ADVANCE_FEE)}` : "sem taxa"}.`, words: "antecipação taxa custo líquido prazo adiantar",
      art: { kind: "conta", title: "Exemplo", lines: [["Missões escolhidas", reais(EXEMPLO)], [r.ADVANCE_FEE ? `Custo de ${porcento(r.ADVANCE_FEE)}` : "Custo", `${taxa ? "− " : ""}${reais(taxa)}`]], total: ["Você recebe", reais(EXEMPLO - taxa)] },
      points: [
        ["Missões inteiras", "Você escolhe quais quer receber antes. Só entra o que já está disponível."],
        ["Prazo", `${r.ADVANCE_DAYS === 0 ? "No mesmo dia, se for dia útil" : r.ADVANCE_DAYS === 1 ? "Até o próximo dia útil" : `Em até ${r.ADVANCE_DAYS} dias úteis`}, às ${r.ADVANCE_UNTIL}h.`],
        ["É opcional", `Esperar ${pix.o} não tem custo. A conta aparece antes de você confirmar.`],
      ], link: { href: "/autonomo/ganhos", name: "Antecipar meus ganhos" } },
    { id: "treinamento", title: aprende ? "Cursos e carteira" : "Documentos e verificação", lead: aprende ? "Algumas funções pedem um curso ou experiência comprovada." : "Quando um documento muda, a equipe confere de novo.", words: "treinamento presencial online experiência pdf carteira de trabalho digital função liberada documento trocar análise recusado inscrição lugares verificação bloqueada",
      art: aprende ? { kind: "escolha", ways: ["Curso", "Carteira de trabalho"], end: "Função liberada" } : { kind: "caminho", steps: [["Envio", "Você manda o documento."], ["Análise", "A equipe confere."], ["Aprovado", "Você volta a reservar."]] },
      points: [
        curso && ["Curso on-line", "Você faz no aplicativo, na hora que quiser."],
        turma && ["Curso presencial", `Os lugares são limitados, e o horário não pode bater com uma missão sua. Desistiu? Cancele até ${r.CLASS_CANCEL_UNTIL ? `${horas(r.CLASS_CANCEL_UNTIL)} antes do começo` : "o começo"}, para liberar o lugar. A função é liberada quando a equipe confirma que você concluiu.`],
        aprende && ["Carteira de trabalho digital", "Já trabalhou na função? Envie o PDF. Se a experiência for confirmada, você não precisa do curso."],
        aprende && ["Prazo da análise", `Até ${horas(r.PROOF_DAYS * 24)} úteis. Enviar a carteira é opcional.`],
        ["Trocou um documento aprovado?", "Ele volta para análise. Até a resposta, você não reserva missões novas que pedem esse documento."],
        ["O novo foi recusado?", "Se foi foto ruim ou arquivo errado, o anterior volta a valer. Nos outros casos, ele não volta: fale com o suporte."],
        ["Conta em verificação", "Você não faz reserva nova até a equipe terminar. O saldo, o extrato e o próximo Pix continuam. As missões já reservadas também, a não ser que você receba um aviso de cancelamento. Para resolver, fale com o suporte."],
      ].filter(Boolean), link: { href: "/autonomo/perfil", name: "Ver no Perfil" } },
    { id: "pontuacao", title: "Pontuação", lead: `Você começa com ${conta(r.FIRST_SCORE, "ponto", "pontos")}, de 100.`, words: "nota avaliação estrelas reputação conquista confiança pontual",
      art: { kind: "partes", parts: r.SCORE },
      points: [
        ["Avaliação", "A loja dá uma nota depois da missão. Você também avalia a loja, e pode contestar uma nota injusta."],
        ...r.SEALS.map((s) => [`Conquista ${s.name}`, `${s.text}. Libera missões especiais.`]),
      ], link: { href: "/autonomo/perfil?aba=reputacao", name: "Ver a minha pontuação" } },
    { id: "conta-propria", title: "Trabalho por conta própria", lead: "Você trabalha para você, missão por missão.", words: "autônomo vínculo inss impostos mei segurança deslocamento",
      art: { kind: "lados", sides: [["Você decide", ["Onde trabalhar", "Quando trabalhar", "Quanto trabalhar"]], ["Fica com você", ["Deslocamento", "INSS", "Impostos"]]] },
      points: [
        ["Sem mínimo e sem exclusividade", "Trabalhe para várias lojas, use outras plataformas ou fique o tempo que quiser sem reservar."],
        ["Sua segurança", "Parou porque a tarefa era arriscada? Não conta como falta. Avise a loja e o suporte."],
      ], link: { href: "/conta-propria", name: "Ler com calma" } },
  ].filter(Boolean);
}
