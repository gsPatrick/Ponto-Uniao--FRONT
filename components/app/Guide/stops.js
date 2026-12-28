/** O que o guia pergunta e o que ele mostra, em cada área. Só textos e condições: quem desenha é Setup.js e Tour.js. */
import { partOn } from "@/lib/parts";
import { diaDaSemana, entre } from "@/lib/regras-texto/escrever";
import { canPublish } from "@/lib/blocked";
import { can, prepaid, walletOf } from "@/lib/company";

/** As perguntas do primeiro acesso: só o que o cadastro não pediu ou a pessoa deixou em branco. push: o estado de hooks/usePush.js. */
export function asksOf(area, settings, { name = "", push = "" } = {}) {
  const has = (v) => !!String(v ?? "").trim(), avisos = ["perguntar", "desligado"].includes(push) && "avisos";
  if (area === "empresa") {
    if (!can(settings, "conta")) return [avisos].filter(Boolean);
    return [!settings.foto && "logo", !has(settings.sobre) && "sobre", settings.unidades.some((u) => !has(u.chegada)) && "chegada", avisos].filter(Boolean);
  }
  const full = has(name) && settings.apelido?.trim() === name.trim() && /\s/.test(name.trim()); // a conta nasce com o nome do documento
  return [!settings.foto && "foto", (!has(settings.apelido) || full) && "apelido", !has(settings.contatoTelefone) && "contato", avisos].filter(Boolean);
}

/**
 * O guia pelo sistema, na ordem em que a pessoa usa: { page, at, icon, title, text }. Ele abre a página e acende a parte marcada com data-guia={at}.
 * Se a parte não estiver na página, o cartão fica no meio e explica do mesmo jeito. O que cita uma regra lê a regra.
 */
const WORKER = [
  { page: "/autonomo/missoes", at: "lista", icon: "search", title: "Escolha a missão", text: "Cada cartão mostra a função, a loja, o horário e quanto você ganha. Toque para ver tudo e arraste para reservar." },
  { page: "/autonomo", at: "agora", icon: "calendar", title: "Confirme que vai", text: ({ CONFIRM_FROM, CONFIRM_UNTIL }) => `A missão reservada aparece aqui. ${entre(CONFIRM_FROM, CONFIRM_UNTIL).replace("e", "E")} antes, confirme a presença. Sem isso, você perde o lugar.` },
  { page: "/autonomo", at: "agora", icon: "qr", title: "Faça check-in e check-out", text: "Ao chegar, leia o QR Code da loja ou digite o código. Faça o mesmo ao sair. É assim que suas horas contam." },
  { page: "/autonomo/ganhos", at: "caminho", icon: "clock", title: "A loja confirma as horas", text: "Aqui você acompanha o valor de cada missão, da reserva até cair na sua conta." },
  { page: "/autonomo/ganhos", at: "pix", icon: "wallet", title: "Receba por Pix", text: ({ PAYOUT_DAY }) => `O Pix sai ${diaDaSemana(PAYOUT_DAY).no}. Se for feriado, vale a data que aparece aqui.${partOn("antecipacao") ? " Quer antes? Toque em Antecipar e veja a taxa antes de aceitar." : ""}` },
  { page: "/autonomo/perfil?aba=cursos", at: "perfil", part: "cursos", icon: "book", title: "Libere mais funções", text: "Algumas funções pedem um curso rápido ou a carteira de trabalho. Você faz os dois aqui." },
  { page: "/autonomo", at: "atalhos", icon: "help", title: "Saiba onde pedir ajuda", text: "Suporte e telefones de emergência ficam aqui, a um toque." },
];
const COMPANY = [
  { page: "/empresa/faturas", at: "saldo", when: (s) => prepaid(s) && can(s, "dinheiro"), icon: "wallet", title: "Ponha saldo", text: "Peça a recarga, pague por Pix e avise. O saldo entra quando a nossa equipe confirma. Cada missão usa uma parte dele." },
  { page: "/empresa/nova", at: "publicar", when: canPublish, icon: "plus", title: "Publique a missão", text: "Escolha a função, os dias, o horário e quantas pessoas. O valor total aparece antes de publicar." },
  { page: "/empresa/missoes", at: "lista", icon: "team", title: "Veja a equipe se formar", text: "Quem reserva aparece aqui, com nota e perfil. O lugar vazio continua aberto para outra pessoa." },
  { page: "/empresa", at: "hoje", icon: "qr", title: "Receba quem chega", text: "Na entrada e na saída, mostre o QR Code ou diga o código da missão. Aqui você vê quem já chegou." },
  { page: "/empresa/missoes?aba=conferir", at: "lista", icon: "clock", title: "Confirme as horas", text: "Quando a missão termina, confira o horário e confirme. É isso que libera o pagamento de quem trabalhou." },
  { page: "/empresa/conta", at: "conta", icon: "store", title: "Organize a empresa", text: "Cadastre unidades e dê acesso a outros gestores, cada um com o seu papel." },
];
const ADMIN = [
  { page: "/admin", at: "fazer", icon: "check", title: "Veja o que fazer", text: "O Início junta tudo que espera você: o que é, de quem é e até quando. Toque em uma linha para resolver." },
  { page: "/admin/cadastros", at: "lista", icon: "doc", title: "Aprove quem chega", text: "Confira os documentos das pessoas e das empresas. Aprove, peça outro ou recuse. Só entra quem você aprovar." },
  { page: "/admin/recargas", at: "lista", icon: "plus", title: "Confirme as recargas", text: ({ MONEY_MODE }) => (MONEY_MODE === "automatico" ? "A Efí recebe e confirma sozinha. Aqui você acompanha o que entrou." : "A empresa paga na sua chave Pix e avisa. Ache o dinheiro no extrato do banco e só então confirme. Aí o saldo dela entra.") },
  { page: "/admin/missoes", at: "lista", icon: "list", title: "Acompanhe as missões", text: "Veja quem vai e quem já chegou. Se a loja e a pessoa não concordarem com as horas, você decide em Para decidir." },
  { page: "/admin/pix", at: "lista", icon: "wallet", title: "Faça o Pix das pessoas", text: ({ PAYOUT_DAY, MONEY_MODE }) => `O Pix sai ${diaDaSemana(PAYOUT_DAY).no}. ${MONEY_MODE === "automatico" ? "A Efí paga sozinha, e aqui ficam os que precisam de você." : "Pague pelo app do seu banco e marque aqui o que já foi pago."}` },
  { page: "/admin/suporte", at: "lista", icon: "chat", title: "Responda quem chama", text: "As conversas chegam aqui, das mais urgentes às mais novas. A pessoa recebe a sua resposta no aplicativo." },
  { page: "/admin/ganho", at: "ganho", icon: "chart", title: "Veja quanto você ganhou", text: "A sua taxa em cada missão, por mês e por empresa." },
  { page: "/admin/sistema", at: "ajustes", icon: "filter", title: "Mude as regras", text: "Taxas, valores, prazos, termos e contatos ficam aqui. Uma mudança vale dali em diante e fica no histórico." },
];
const STOPS = { autonomo: WORKER, empresa: COMPANY, admin: ADMIN };
export const pathOf = (page) => page.split("?")[0];
/** open(path): a pessoa tem essa página no menu. */
export function stopsOf(area, settings, values, open = () => true) {
  const list = STOPS[area].filter((s) => (!s.part || partOn(s.part)) && (!s.when || s.when(settings)) && open(pathOf(s.page)));
  return list.map((s) => ({ ...s, text: typeof s.text === "function" ? s.text(values) : s.text }));
}
export const WELCOME = {
  autonomo: ["Aprenda a usar o Ponto União", "Um guia pelo sistema, da reserva ao Pix."],
  empresa: ["Aprenda a usar o Ponto União", "Um guia pelo sistema, do saldo às horas da equipe."],
  admin: ["Aprenda a usar o painel", "Um guia pelo seu dia: o que chega, o que pagar e onde mudar as regras."],
};

/** Para onde a pessoa vai no fim: o primeiro passo de verdade. */
export function firstStep(area, settings, data) {
  if (area === "admin") return { name: "Ver primeiros passos", href: "/admin/comecar", text: "Agora é conferir se está tudo preenchido." };
  if (area !== "empresa") return { name: "Ver missões", href: "/autonomo/missoes", text: "Agora é escolher a primeira missão." };
  if (!settings.unidades.length && can(settings, "conta")) return { name: "Cadastrar unidade", href: "/empresa/conta?aba=unidades", text: "Agora é cadastrar a primeira unidade." };
  const empty = !settings.unidades.some((u) => walletOf(data, u.id) > 0);
  if (prepaid(settings) && empty && can(settings, "dinheiro")) return { name: "Adicionar saldo", href: "/empresa/faturas", text: "Agora é pôr saldo para publicar a primeira missão." };
  if (canPublish(settings)) return { name: "Publicar missão", href: "/empresa/nova", text: "Agora é publicar a primeira missão." };
  return { name: "Ver missões", href: "/empresa/missoes", text: "As missões da empresa já estão aqui." };
}
