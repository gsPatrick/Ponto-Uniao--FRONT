/** O que o guia pergunta e o que ele mostra, em cada área. Só textos e condições: quem desenha é Setup.js e Tour.js. */
import { partOn } from "@/lib/parts";
import { diaDaSemana, entre } from "@/lib/regras-texto/escrever";
import { canPublish } from "@/lib/blocked";
import { can, prepaid, walletOf } from "@/lib/company";

/** As perguntas do primeiro acesso: só o que o cadastro não pediu ou a pessoa deixou em branco. push: o estado de hooks/usePush.js. shirt: a camiseta é obrigatória? */
export function asksOf(area, settings, { name = "", push = "", shirt = false } = {}) {
  const has = (v) => !!String(v ?? "").trim(), avisos = ["perguntar", "desligado"].includes(push) && "avisos";
  if (area === "empresa") {
    if (!can(settings, "conta")) return [avisos].filter(Boolean);
    return [!settings.foto && "logo", !has(settings.sobre) && "sobre", settings.unidades.some((u) => !has(u.chegada)) && "chegada", avisos].filter(Boolean);
  }
  const full = has(name) && settings.apelido?.trim() === name.trim() && /\s/.test(name.trim()); // a conta nasce com o nome do documento
  return [!settings.foto && "foto", (!has(settings.apelido) || full) && "apelido", !has(settings.contatoTelefone) && "contato", shirt && !settings.camisetaEm && (!settings.camiseta || settings.camiseta.estado === "recusada") && "camiseta", avisos].filter(Boolean);
}

/**
 * O guia pelo sistema: um capítulo para cada item do menu, na ordem do menu. Primeiro acende o item e diz o que tem ali (menu); depois abre cada página dele (stops).
 *   href   o item do menu; o nome e o ícone vêm dele. Sem o item, o capítulo não aparece
 *   stops  { page, at, title, text }: abre a página e acende a parte marcada com data-guia={at}. Se ela não estiver lá, acende o título da página
 *   door   antes de abrir a página, acende a aba ou o botão que leva a ela e diz o que tem ali. Só o texto: a aba da própria página.
 *          { at, title, text, page }: outro lugar para acender, outro nome, ou a página onde a entrada fica (sem page, a da parada anterior)
 * Todo item do menu tem capítulo, e toda página do admin tem parada: test/regressao/guia-do-primeiro-acesso.test.js confere. O que cita uma regra lê a regra.
 */
const auto = ({ MONEY_MODE }) => MONEY_MODE === "automatico";
const WORKER = [
  { href: "/autonomo", menu: "O resumo do seu dia: a próxima missão, o que você tem a receber e os atalhos.", stops: [
    { page: "/autonomo", at: "agora", title: "Sua próxima missão", text: ({ CONFIRM_FROM, CONFIRM_UNTIL }) => `A missão reservada aparece aqui. ${entre(CONFIRM_FROM, CONFIRM_UNTIL).replace("e", "E")} antes, confirme a presença para não perder o lugar.` },
    { page: "/autonomo", at: "agora", title: "Check-in e check-out", text: "Ao chegar, leia o QR Code da loja ou digite o código. Faça o mesmo ao sair. É assim que suas horas contam." },
    { page: "/autonomo", at: "atalhos", title: "Atalhos e ajuda", text: "Suporte e telefones de emergência ficam aqui, a um toque." },
  ] },
  { href: "/autonomo/missoes", menu: "As missões abertas e as que você já reservou.", stops: [
    { page: "/autonomo/missoes", at: "lista", title: "Escolha a missão", text: "Cada cartão mostra a função, a loja, o horário e quanto você ganha. Toque para ver tudo e arraste para reservar." },
    { page: "/autonomo/missoes?aba=minhas", at: "lista", door: { at: "aba:minhas", title: "Minhas", text: "As missões que você reservou ficam nesta aba." }, title: "Suas missões", text: "Toque no dia, no calendário, para ver a missão dele. Toque na missão para confirmar, avisar um atraso ou cancelar." },
  ] },
  { href: "/autonomo/ganhos", menu: "Quanto você ganhou, quanto falta cair e o que já recebeu.", stops: [
    { page: "/autonomo/ganhos", at: "pix", title: "Receba por Pix", text: ({ PAYOUT_DAY }) => `O Pix sai ${diaDaSemana(PAYOUT_DAY).no}. Se for feriado, vale a data que aparece aqui.${partOn("antecipacao") ? " Quer antes? Toque em Antecipar." : ""}` },
    { page: "/autonomo/ganhos", at: "caminho", title: "O caminho do dinheiro", text: "Aqui você acompanha o valor de cada missão, da reserva até cair na sua conta. Ele anda quando a loja confirma as horas." },
    { page: "/autonomo/ganhos?aba=extrato", at: "aba", door: { at: "aba:extrato", title: "Extrato", text: "Cada Pix que você já recebeu fica nesta aba." }, title: "Extrato", text: "Toque em um Pix para ver as missões que entraram nele. Dá para baixar tudo em uma planilha." },
  ] },
  { href: "/autonomo/relatorios", menu: "Tudo o que você fez e recebeu, pronto para ver e baixar.", stops: [
    { page: "/autonomo/relatorios", at: "relatorios", title: "Seus relatórios", text: "Toque em um, escolha o período e os outros filtros. Depois baixe em PDF ou em planilha." },
  ] },
  { href: "/autonomo/perfil", menu: "Seus dados, sua nota, seus documentos e os cursos.", stops: [
    { page: "/autonomo/perfil", at: "perfil", title: "O que a loja vê de você", text: "Foto, nota e experiência. Um perfil completo ajuda a loja a conhecer você." },
    { page: "/autonomo/perfil?aba=reputacao", at: "perfil", door: { at: "aba:reputacao", title: "Reputação", text: "Sua pontuação e o que as lojas disseram ficam aqui." }, title: "Sua reputação", text: "Veja o que faz a pontuação subir. Se uma nota for injusta, você contesta aqui." },
    { page: "/autonomo/perfil?aba=cursos", at: "perfil", part: "cursos", door: { at: "aba:cursos", title: "Cursos", text: "É nesta aba que você libera mais funções." }, title: "Libere mais funções", text: "Algumas funções pedem um curso rápido ou a carteira de trabalho. Você faz os dois aqui." },
    { page: "/autonomo/perfil?aba=agenda", at: "perfil", door: { at: "aba:agenda", title: "Agenda", text: "Os dias e os horários em que você pode trabalhar." }, title: "Sua agenda", text: "Marque quando você pode. Isso ajuda a encontrar missões que cabem no seu dia." },
    { page: "/autonomo/documentos", at: "dados", door: { page: "/autonomo/perfil", title: "Documentos e dados", text: "Este botão leva aos seus documentos." }, title: "Documentos e dados", text: "Envie ou troque um documento e veja tudo o que guardamos sobre você." },
    { page: "/autonomo/camiseta", at: "camiseta", part: "camiseta", door: { page: "/autonomo/perfil", text: "Este botão é para pedir a camiseta." }, title: "Camiseta", text: "Escolha o tamanho e como receber. Se ela for obrigatória, a página avisa: aí o check-in só abre depois que você receber a sua." },
    { page: "/autonomo/comunidade", at: "comunidade", part: "comunidade", door: { page: "/autonomo/perfil", text: "Este botão leva às conversas de quem trabalha." }, title: "Comunidade", text: "Troque experiência com outras pessoas e leia dicas curtas." },
    { page: "/autonomo/vida", at: "vida", part: "vida", door: { page: "/autonomo/perfil", text: "Este botão leva ao texto do dia." }, title: "Vida", text: "Um texto curto por dia. Guarde os que você gostar." },
  ] },
  { href: "/autonomo/configuracoes", menu: "Avisos, aparência, segurança e ajuda.", stops: [
    { page: "/autonomo/configuracoes", at: "ajustes", title: "Deixe do seu jeito", text: "Escolha os avisos, o tema e o tamanho do texto. Em Ajuda, você fala com o suporte e vê este guia de novo." },
    { page: "/autonomo/regras", at: "regras", door: { page: "/autonomo/configuracoes?topico=ajuda", text: "Em Ajuda, este botão leva às regras." }, title: "Regras", text: "Reserva, presença, falta e pagamento, com os prazos de hoje. Toque em um assunto para ler." },
  ] },
];
const COMPANY = [
  { href: "/empresa", menu: "O dia da empresa: quem chega, quem falta e o que espera você.", stops: [
    { page: "/empresa", at: "hoje", title: "Receba quem chega", text: "Na entrada e na saída, mostre o QR Code ou diga o código da missão. Aqui você vê quem já chegou." },
  ] },
  { href: "/empresa/missoes", menu: "Todas as missões que a empresa publicou.", stops: [
    { page: "/empresa/missoes", at: "lista", title: "Veja a equipe se formar", text: "Quem reserva aparece aqui, com nota e perfil. O lugar vazio continua aberto para outra pessoa." },
    { page: "/empresa/missoes?aba=conferir", at: "lista", door: { at: "aba:conferir", title: "Conferir", text: "A missão que terminou vem para esta aba." }, title: "Confirme as horas", text: "Quando a missão termina, confira o horário e confirme. É isso que libera o pagamento de quem trabalhou." },
  ] },
  { href: "/empresa/nova", when: canPublish, menu: "É por aqui que você chama gente para trabalhar.", stops: [
    { page: "/empresa/nova", at: "publicar", title: "Publique a missão", text: "Escolha a função, os dias, o horário e quantas pessoas. O valor total aparece antes de publicar." },
  ] },
  { href: "/empresa/faturas", menu: "O dinheiro da empresa: o que entrou, o que foi usado e cada gasto.", stops: [
    { page: "/empresa/faturas", at: "saldo", when: prepaid, title: "Ponha saldo", text: "Peça a recarga, pague por Pix e avise. O saldo entra quando o pagamento é confirmado. Cada missão usa uma parte dele." },
    { page: "/empresa/faturas", at: "topo", when: (s) => !prepaid(s), title: "Veja as faturas", text: "Quanto a empresa gastou, o que vence e o que já foi pago." },
  ] },
  { href: "/empresa/relatorios", menu: "Gastos, missões e presença da empresa, prontos para ver e baixar.", stops: [
    { page: "/empresa/relatorios", at: "relatorios", title: "Seus relatórios", text: "Toque em um, escolha o período e os outros filtros. Depois baixe em PDF ou em planilha." },
  ] },
  { href: "/empresa/conta", menu: "Os dados da empresa, as unidades e quem mais usa a conta.", stops: [
    { page: "/empresa/conta", at: "conta", title: "Os dados da empresa", text: "O nome, a logo e a apresentação que as pessoas veem antes de reservar." },
    { page: "/empresa/conta?aba=unidades", at: "conta", door: { at: "aba:unidades", title: "Unidades", text: "Cada loja da empresa fica nesta aba." }, title: "Suas unidades", text: "Cadastre o endereço de cada uma e diga como a pessoa entra ao chegar." },
    { page: "/empresa/conta?aba=gestores", at: "conta", door: { at: "aba:gestores", title: "Gestores", text: "Quem mais usa a conta aparece aqui." }, title: "Seus gestores", text: "Convide outras pessoas, cada uma com o seu papel. Assim ninguém divide a senha." },
    { page: "/empresa/documentos", at: "dados", when: (s) => can(s, "conta"), door: { page: "/empresa/conta", text: "Este botão leva aos documentos da empresa." }, title: "Documentos e dados", text: "Envie ou troque um documento e veja tudo o que guardamos sobre a empresa." },
  ] },
  { href: "/empresa/configuracoes", menu: "Avisos, aparência, segurança e ajuda.", stops: [
    { page: "/empresa/configuracoes", at: "ajustes", title: "Deixe do seu jeito", text: "Escolha os avisos, o tema e o tamanho do texto. Em Ajuda, você fala com o suporte e vê este guia de novo." },
    { page: "/empresa/regras", at: "regras", door: { page: "/empresa/configuracoes?topico=ajuda", text: "Em Ajuda, este botão leva às regras." }, title: "Regras", text: "Publicação, presença, horas e pagamento, com os prazos de hoje. Toque em um assunto para ler." },
  ] },
];
const ADMIN = [
  { href: "/admin", menu: "Comece o dia por aqui. O número ao lado de cada item diz quantas coisas esperam você.", stops: [
    { page: "/admin", at: "fazer", title: "O que fazer", text: "Tudo que espera você, do mais atrasado ao mais novo: o que é, de quem é e até quando. Toque em uma linha para resolver." },
  ] },
  { href: "/admin/cadastros", menu: "Quem quer entrar no Ponto União. Só entra quem você aprovar.", stops: [
    { page: "/admin/cadastros", at: "lista", title: "Cadastros", text: "Pessoas e empresas novas. Abra, confira os dados e aprove, peça outro documento ou recuse." },
    { page: "/admin/documentos", at: "lista", door: "Os papéis de quem já entrou ficam nesta aba.", title: "Documentos", text: "Um documento trocado ou uma carteira de trabalho para liberar funções. Abra, confira e decida." },
    { page: "/admin/verificacao", at: "lista", door: "Contas com algo estranho e pedidos de gestores ficam aqui.", title: "Verificação", text: "Enquanto você não decide, a conta pode ficar sem reservar ou publicar." },
  ] },
  { href: "/admin/missoes", menu: "O que as empresas publicaram e quem vai trabalhar.", stops: [
    { page: "/admin/missoes", at: "lista", title: "Missões", text: "Veja quem já chegou, quem falta e onde ainda há lugar." },
    { page: "/admin/missoes/decidir", at: "lista", door: "Quando a loja e a pessoa não concordam, o caso vem para cá.", title: "Para decidir", text: "Pode ser sobre as horas, a entrada ou uma falta. Ouça os dois lados e decida." },
  ] },
  { href: "/admin/suporte", menu: "Quem precisa de ajuda, as notas e as camisetas.", stops: [
    { page: "/admin/suporte", at: "lista", title: "Pedidos", text: "Abra um pedido, leia e responda. A pessoa recebe a sua resposta no aplicativo." },
    { page: "/admin/notas", at: "lista", door: "Quando alguém acha uma nota injusta, o pedido vem para esta aba.", title: "Notas", text: "Leia o que a pessoa escreveu e decida se a nota continua valendo." },
    { page: "/admin/camisetas", at: "lista", door: "Os pedidos de camiseta ficam aqui.", title: "Camisetas", text: "Veja quem pediu, o tamanho e para onde enviar." },
  ] },
  { href: "/admin/pix", menu: "O dinheiro de quem trabalhou.", stops: [
    { page: "/admin/pix", at: "lista", title: "Pix das pessoas", text: (v) => `O Pix sai ${diaDaSemana(v.PAYOUT_DAY).no}. ${auto(v) ? "A Efí paga sozinha, e aqui ficam os que pedem a sua atenção." : "Faça no seu banco e marque como feito aqui."}` },
    { page: "/admin/retidos", at: "lista", door: "Os ganhos que estão segurados ficam nesta aba.", title: "Retidos", text: "Veja o motivo de cada um e libere quando estiver resolvido." },
    { page: "/admin/contestacoes", at: "lista", door: "Os valores que alguém não aceitou ficam aqui.", title: "Contestados", text: "Pode ser uma empresa ou uma pessoa. Confira o que foi escrito e responda." },
  ] },
  { href: "/admin/recargas", menu: "O dinheiro que as empresas põem para publicar missões.", stops: [
    { page: "/admin/recargas", at: "lista", title: "Recargas", text: (v) => (auto(v) ? "A Efí recebe e confirma sozinha. Aqui você acompanha o que entrou." : "A empresa paga na sua chave Pix e avisa. Confira no extrato do banco e toque em “O dinheiro chegou”.") },
    { page: "/admin/saldos", at: "lista", door: "Esta aba mostra quanto cada empresa ainda tem para usar.", title: "Saldos", text: "Se algo entrou errado, abra a empresa e corrija aqui." },
    { page: "/admin/faturas", at: "lista", door: "Esta aba é das empresas que pagam depois.", title: "Faturas", text: "Veja o que está aberto, o que venceu e o que já foi pago." },
  ] },
  { href: "/admin/ganho", menu: "Quanto fica com você.", stops: [
    { page: "/admin/ganho", at: "ganho", title: "Ganho", text: "A sua taxa em cada missão, por mês e por empresa." },
    { page: "/admin/efi", at: "topo", door: "A conta por onde passa o Pix automático.", title: "Conta Efí", text: (v) => (auto(v) ? "O saldo na Efí, os Pix que esperam e a sua comissão." : "Só é usada quando o Pix automático estiver ligado. Por enquanto, você paga e confirma à mão.") },
  ] },
  { href: "/admin/relatorios", menu: "Todos os números do Ponto União em um lugar só.", stops: [
    { page: "/admin/relatorios", at: "relatorios", title: "Seus relatórios", text: "Toque em um, escolha o período e os outros filtros. Depois baixe em PDF ou em planilha." },
  ] },
  { href: "/admin/pessoas", menu: "Todo mundo que já tem conta.", stops: [
    { page: "/admin/pessoas", at: "lista", title: "Autônomos", text: "Busque pelo nome e veja missões, ganhos e documentos. Dá para suspender ou reativar a conta." },
    { page: "/admin/empresas", at: "lista", door: "As empresas ficam nesta aba, separadas das pessoas.", title: "Empresas", text: "Veja unidades, gestores, saldo e a situação da conta de cada uma." },
  ] },
  { href: "/admin/cursos", menu: "Os cursos presenciais que liberam funções.", stops: [
    { page: "/admin/cursos", at: "lista", title: "Turmas", text: "Crie uma turma, veja quem se inscreveu e marque quem veio. A função é liberada para quem participou." },
  ] },
  { href: "/admin/comunidade", menu: "O que as pessoas escrevem umas para as outras.", stops: [
    { page: "/admin/comunidade", at: "lista", title: "Publicações", text: "Leia o que foi denunciado e decida o que fica no ar. Quem denunciou nunca aparece." },
    { page: "/admin/dicas", at: "lista", door: "As dicas que as pessoas mandaram ficam aqui.", title: "Dicas", text: "Leia e escolha quais vão para o mural." },
  ] },
  { href: "/admin/sistema", menu: "As regras do Ponto União, todas em botões. Nada de código.", stops: [
    { page: "/admin/sistema", at: "ajustes", title: "Sistema", text: "Taxas, valores, prazos, termos e contatos. Uma mudança vale dali em diante e fica no histórico." },
    { page: "/admin/comecar", at: "passos", door: "Este botão, no fim da lista, mostra o que falta preencher.", title: "Primeiros passos", text: "Siga do começo ao fim para abrir ao público." },
  ] },
  { href: "/admin/registro", menu: "O que já aconteceu no painel.", stops: [
    { page: "/admin/registro", at: "lista", title: "Registro", text: "Quem fez o quê, com o dia e a hora. É só para ler." },
    { page: "/admin/uso", at: "topo", door: "Esta aba mostra como as pessoas usam o aplicativo.", title: "Uso do aplicativo", text: "Veja quais telas elas mais abrem. Ajuda a saber o que melhorar primeiro." },
  ] },
  { href: "/admin/configuracoes", menu: "O que é seu: a sua conta, os avisos e a aparência do painel.", stops: [
    { page: "/admin/configuracoes", at: "ajustes", title: "Configurações", text: "Tema, tamanho do texto, segurança e espaço dos arquivos. Em Ajuda, você vê este guia de novo." },
  ] },
];
const CHAPTERS = { autonomo: WORKER, empresa: COMPANY, admin: ADMIN };
export const pathOf = (page) => page.split("?")[0];
/**
 * As paradas do guia, em fila. items: o menu da pessoa ({ href, name, icon }). folded: os endereços que, neste aparelho, ficam dentro de "Mais".
 * press: a parada é na aba ou no botão que abre a próxima.
 * chapter, n e of: o nome do capítulo, o número dele e quantos são. menu: a parada é no menu; inMore: com "Mais" aberto.
 */
export function stopsOf(area, settings, values, items, folded = []) {
  const say = (t) => (typeof t === "function" ? t(values) : t);
  const list = CHAPTERS[area].flatMap((c) => { const item = items.find((i) => i.href === c.href); return item && (!c.when || c.when(settings)) ? [{ ...c, item }] : []; });
  const first = list.find((c) => folded.includes(c.href));
  return list.flatMap((c, i) => {
    const base = { chapter: c.item.name, icon: c.item.icon, n: i + 1, of: list.length };
    return [
      ...(c === first ? [{ ...base, menu: true, at: "mais", title: "O resto fica em Mais", text: "Na barra ficam os itens que você mais usa. Os outros estão aqui." }] : []),
      { ...base, menu: true, head: true, inMore: folded.includes(c.href), at: c.href, title: c.item.name, text: say(c.menu) },
      ...c.stops.filter((s) => (!s.part || partOn(s.part, values)) && (!s.when || s.when(settings))).flatMap(({ part, when, door, ...s }, k, all) => [...(door ? [{ ...base, page: all[k - 1]?.page, press: true, at: `aba:${s.page}`, title: s.title, ...(typeof door === "string" ? { text: door } : door) }] : []), { ...base, ...s, text: say(s.text) }]),
    ];
  });
}
export const WELCOME = {
  autonomo: ["Aprenda a usar o Ponto União", "Um guia pelo menu: o que tem em cada página e como usar."],
  empresa: ["Aprenda a usar o Ponto União", "Um guia pelo menu: o que tem em cada página e como usar."],
  admin: ["Aprenda a usar o painel", "Um guia pelo menu inteiro: o que tem em cada página e o que fazer nela."],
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
