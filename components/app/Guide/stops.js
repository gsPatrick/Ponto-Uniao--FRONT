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
export const pathOf = (page) => page.split("?")[0];
/** open(path): a pessoa tem essa página no menu. */
export function stopsOf(area, settings, values, open = () => true) {
  const list = (area === "empresa" ? COMPANY : WORKER).filter((s) => (!s.part || partOn(s.part)) && (!s.when || s.when(settings)) && open(pathOf(s.page)));
  return list.map((s) => ({ ...s, text: typeof s.text === "function" ? s.text(values) : s.text }));
}
export const WELCOME = {
  autonomo: ["Aprenda a usar o Ponto União", "Um guia pelo sistema, da reserva ao Pix."],
  empresa: ["Aprenda a usar o Ponto União", "Um guia pelo sistema, do saldo às horas da equipe."],
};

/** Para onde a pessoa vai no fim: o primeiro passo de verdade. */
export function firstStep(area, settings, data) {
  if (area !== "empresa") return { name: "Ver missões", href: "/autonomo/missoes", text: "Agora é escolher a primeira missão." };
  if (!settings.unidades.length && can(settings, "conta")) return { name: "Cadastrar unidade", href: "/empresa/conta?aba=unidades", text: "Agora é cadastrar a primeira unidade." };
  const empty = !settings.unidades.some((u) => walletOf(data, u.id) > 0);
  if (prepaid(settings) && empty && can(settings, "dinheiro")) return { name: "Adicionar saldo", href: "/empresa/faturas", text: "Agora é pôr saldo para publicar a primeira missão." };
  if (canPublish(settings)) return { name: "Publicar missão", href: "/empresa/nova", text: "Agora é publicar a primeira missão." };
  return { name: "Ver missões", href: "/empresa/missoes", text: "As missões da empresa já estão aqui." };
}
