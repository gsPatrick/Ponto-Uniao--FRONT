/**
 * O mapa das configurações do autônomo: só como o aplicativo se comporta.
 * Dados pessoais ficam em Perfil; Pix, em Ganhos; filtros, em Missões. A tela, a busca e o celular nascem
 * daqui: para incluir uma opção, basta acrescentar uma linha.
 *
 * Tipos: switch, look (escolha da aparência), choice, chips, field (abre folha), link, action, info, live, devices.
 * sure: antes de mudar, pede a senha.
 */
import { VERSION } from "@/components/app/OldApp/version";
import { inApp } from "@/lib/apps";
import { CANAIS, existe, temCanal } from "@/lib/config/avisos";
import { LIVE } from "@/lib/api";
import { contactsOf } from "@/lib/contact";

/** Aviso que só é verdade sem a API. */
const demoOnly = (text) => (LIVE ? undefined : text);
const HOURS = Array.from({ length: 24 }, (_, h) => [String(h), `${h}h`]);

/** O que a pessoa não consegue tirar do sino. */
const MUST = "Os de segurança, dinheiro e dados pessoais aparecem sempre.";
const TOPICS = [
  { id: "seguranca", note: demoOnly("Demonstração: as escolhas ficam salvas neste aparelho, mas só terão efeito com o sistema real."), section: "Conta", name: "Segurança", icon: "lock", text: "Rosto, digital, senha e aparelhos", words: ["Face ID", "Touch ID", "Biometria", "Entrar com rosto ou digital"], groups: [
    { title: "Acesso", items: [
      { t: "link", id: "senha", name: "Senha", text: "Receba um código e crie outra.", href: "/entrar?etapa=esqueci", label: "Trocar" },
      { t: "switch", sure: true, id: "duasEtapas", name: "Verificação em duas etapas", text: "Pede um código ao entrar em aparelho novo." },
      { t: "switch", id: "novoAcesso", name: "Avisar novo acesso", text: "Mensagem quando alguém entrar na sua conta." },
    ] },
    { title: "Aparelhos conectados", items: [
      { t: "devices", id: "aparelhos", name: "Aparelhos conectados", text: "Quem está com a sua conta aberta. Desconectar, encerrar sessão." },
      { t: "action", id: "sair", name: "Sair da conta", text: "Você volta para a tela de acesso.", label: "Sair" },
    ] },
  ] },
  { id: "avisos", section: "Preferências", name: "Avisos", icon: "bell", text: "O que, onde e quando receber", groups: [
    { title: "Onde receber", items: [
      { t: "switch", id: "canalApp", name: "No sino do Início", text: MUST },
      { t: "switch", id: "canalEmail", name: "E-mail" },
      { t: "switch", id: "comprovante", name: "Comprovante por e-mail", text: "Um resumo a cada repasse." },
    ] },
    { title: "Quando receber", items: [
      { t: "choice", id: "antes", name: "Lembrar da missão", options: [["1", "1 hora antes"], ["3", "3 horas antes"], ["12", "12 horas antes"]] },
      { t: "switch", id: "silencio", name: "Não perturbe", text: "Só avisos de missões do dia." },
      { t: "choice", id: "silencioDe", name: "Começa às", options: HOURS, show: "silencio" },
      { t: "choice", id: "silencioAte", name: "Termina às", options: HOURS, show: "silencio" },
    ] },
  ], words: ["Notificações", "Push", "Avisos neste aparelho"], note: `Os avisos no aparelho já saem sozinhos, com os dados deste aparelho.${demoOnly(" Demonstração: o e-mail entra com o sistema.") ?? ""}` },
  { id: "aplicativo", section: "Preferências", name: "Aplicativo", icon: "download", text: "Instalação, internet e permissões", words: ["Instalar", "Baixar o aplicativo", "Atualização", "Versão nova"], groups: [
    { title: "Sem internet", items: [
      { t: "live", id: "conexao", name: "Conexão" },
      { t: "live", id: "fila", name: "Esperando para sair", text: "O que você fez sem internet. Sai sozinho quando ela voltar." },
      { t: "live", id: "telas", name: "Telas guardadas", text: "Abrem mesmo sem conexão." },
      { t: "action", id: "guardar", name: "Guardar as telas de novo", text: "Se algo não abrir sem internet.", label: "Guardar", only: "publicado" },
    ] },
    { title: "Permissões do aparelho", items: [
      { t: "perm", id: "notifications", name: "Notificações", text: "Para os avisos com o aplicativo fechado." },
      { t: "perm", id: "camera", name: "Câmera", text: "Para fotos e QR Code." },
      { t: "perm", id: "geolocation", name: "Localização", text: "Para mostrar missões perto de você." },
    ] },
    { title: "No dia a dia", items: [
      { t: "switch", id: "vibrar", name: "Vibrar ao tocar", text: "Um toque curto quando algo encaixa.", only: "vibra" },
      { t: "switch", id: "numero", name: "Número no ícone", text: "Quantos avisos esperam por você.", only: "numero" },
      { t: "live", id: "espaco", name: "Espaço usado", text: "Neste aparelho." },
    ] },
  ] },
  { id: "personalizacao", section: "Preferências", name: "Personalização", icon: "look", text: "Tema, menu e texto", groups: [], words: ["Tema", "Modo escuro", "Menu lateral", "Menu de baixo", "Tamanho do texto"] },
  { id: "acessibilidade", section: "Preferências", name: "Acessibilidade e idioma", icon: "access", text: "Leitura, contraste, movimento e idioma", words: ["Negrito", "Letra maior", "Fonte", "Teclado", "Calendário"], groups: [
    { title: "Ver melhor", items: [
      { t: "pref", id: "contraste", on: "alto", name: "Alto contraste", text: "Textos e linhas mais fortes." },
      { t: "pref", id: "movimento", on: "menos", name: "Menos movimento", text: "Troca as animações por mudanças diretas." },
      { t: "look", id: "tema", name: "Tema", text: "Claro, escuro ou igual ao do aparelho.", options: [["encontro", "Claro"], ["tarde", "Escuro"], ["auto", "Automático"]] },
      { t: "pref", id: "foco", on: "forte", name: "Destacar a seleção", text: "Contorno mais grosso para quem usa o teclado." },
    ] },
    { title: "Ler melhor", items: [
      { t: "look", id: "texto", name: "Tamanho do texto", text: "Vale em todas as telas.", options: [["normal", "Normal"], ["grande", "Grande"], ["maior", "Maior"]] },
      { t: "pref", id: "negrito", on: "sim", name: "Texto em negrito", text: "Letras mais grossas." },
      { t: "pref", id: "leitura", on: "folga", name: "Mais espaço no texto", text: "Letras, palavras e linhas mais separadas." },
    ] },
    { title: "Idioma e região", items: [
      { t: "info", id: "idioma", name: "Idioma", value: "Português (Brasil)" },
      { t: "live", id: "fuso", name: "Fuso horário" },
      { t: "info", id: "moeda", name: "Moeda", value: "Real (R$)" },
      { t: "look", id: "semana", name: "A semana começa", text: "Nos calendários.", options: [["domingo", "No domingo"], ["segunda", "Na segunda"]] },
    ] },
  ] },

  { id: "privacidade", note: demoOnly("Demonstração: as escolhas de compartilhamento só terão efeito com o sistema real. A cópia dos dados já é de verdade."), section: "Privacidade", name: "Privacidade", icon: "shield", text: "O que aparece e seus dados", groups: [
    { title: "O que aparece", items: [
      { t: "switch", id: "ocultar", name: "Ocultar valores ao abrir", text: "O Início abre com o saldo escondido." },
      { t: "choice", id: "localizacao", name: "Localização", text: "Para mostrar missões perto de você.", options: [["uso", "Durante o uso"], ["nunca", "Nunca"]] },
      { t: "switch", id: "fotoLojas", name: "Mostrar foto às lojas", text: "Só para as lojas em que você reservou." },
    ] },
    { title: "Seus dados", items: [
      { t: "link", id: "central", name: "Documentos e dados", text: "Tudo o que guardamos, seus direitos e autorizações.", href: "/autonomo/documentos", label: "Abrir" },
      { t: "action", id: "baixar", name: "Baixar meus dados", text: "Uma cópia do que está salvo aqui.", label: "Baixar" },
      { t: "action", id: "excluir", name: "Excluir conta", text: "Apaga seus dados. Não dá para desfazer.", label: "Excluir", danger: true },
    ] },
  ] },
  { id: "armazenamento", section: "Privacidade", name: "Dados e armazenamento", icon: "disk", text: LIVE ? "Economia e limpeza" : "Economia, limpeza e demonstração", words: LIVE ? [] : ["Simular conta nova", "Simular suspensão", "Simular check-in esquecido", "Simular valor retido", "Simular termos novos", "Simular documento pedido", "Simular conta desativada"], groups: [
    { title: "Internet", items: [
      { t: "switch", id: "economia", name: "Economizar internet", text: "Carrega menos imagens fora do Wi‑Fi." },
    ] },
    { title: "Limpeza", items: [
      { t: "action", id: "padrao", name: "Restaurar configurações", text: "Voltam ao padrão. Seus dados ficam.", label: "Restaurar" },
    ] },
    ...(LIVE ? [] : [{ title: "Demonstração", items: [
      { t: "action", id: "simular", name: "Simular situações", text: "Conta nova, falta, termos novos, documento pedido e outras.", label: "Abrir" },
      { t: "action", id: "recomecar", name: "Recomeçar", text: "Missões e ganhos voltam ao começo, e as simulações são desfeitas.", label: "Recomeçar" },
    ] }]),
  ] },
  { id: "termos", section: "Privacidade", name: "Termos legais", icon: "doc", text: "Regras e textos completos", groups: [], words: ["Termos de uso", "Política de privacidade", "Trabalho por conta própria"] },

  { id: "ajuda", section: "Suporte", name: "Ajuda", icon: "help", text: "Regras, dúvidas e seus pedidos", words: ["Seus pedidos de suporte"], groups: [
    { title: "Fale com a gente", items: [
      { t: "link", id: "regras", name: "Regras", text: "Reserva, presença, falta e pagamento.", href: "/autonomo/regras", label: "Ver" },
      { t: "link", id: "guia", name: "Como usar o aplicativo", text: "Um guia pelo sistema, passo a passo.", href: "/autonomo?guia=1", label: "Ver" },
      { t: "link", id: "duvidas", name: "Dúvidas frequentes", text: "Pagamento, cancelamento e cadastro.", href: "/#duvidas", label: "Ver", out: true },
      { t: "action", id: "suporte", name: "Falar com o suporte", text: "Conte o que aconteceu.", label: "Escrever" },
    ] },
  ] },
  { id: "sobre", section: "Suporte", name: "Sobre", icon: "info", text: "Versão, novidades e avaliação", groups: [
    { title: "Aplicativo", items: [
      { t: "info", id: "versao", name: "Versão", value: `${VERSION} (${process.env.VERSAO})` },
      { t: "action", id: "novo", name: "Novidades", text: "O que mudou nesta versão.", label: "Ver" },
      { t: "action", id: "compartilhar", name: "Indicar para alguém", text: "Compartilhe o Ponto União.", label: "Compartilhar" },
    ] },
    { title: "Sua opinião", items: [{ t: "rating", id: "nota", name: "O que você acha do aplicativo?" }] },
  ] },
];
export default TOPICS;
/** Em Ajuda, depois do suporte do aplicativo, os contatos que a equipe preencheu. Sem nenhum, só o suporte. */
export const withContacts = (topics, c) => topics.map((t) => (t.id !== "ajuda" ? t : { ...t, groups: t.groups.map((g) => ({ ...g, items: [
  ...g.items, ...contactsOf(c).map((x) => ({ t: "link", ...x })),
  ...[["horario", "Horário de atendimento"], ["endereco", "Endereço"]].filter(([id]) => c[id]).map(([id, name]) => ({ t: "text", id, name, text: c[id] })),
] })) }));

const CANAL = { canalApp: "sino", canalEmail: "email" };
/** Em Avisos, só os canais e as escolhas que a equipe deixou ligados. O que sai da tela sai também da busca. */
export const withNotices = (topics, avisos, area) => topics.map((t) => (t.id !== "avisos" ? t : { ...t,
  ...(t.extra && { extra: t.extra.filter(([id]) => existe(avisos, area, id)) }),
  groups: t.groups.map((g) => ({ ...g, items: g.items.filter((i) => (CANAL[i.id] ? (avisos[area]?.canais ?? CANAIS).includes(CANAL[i.id]) : i.id === "comprovante" ? temCanal(avisos, area, "pagamentos", "email") : i.id === "antes" ? existe(avisos, area, "lembrete") : true)) })).filter((g) => g.items.length) }));

/** Opções que só fazem sentido onde o aparelho deixa. As outras nem aparecem. */
const CAN = {
  vibra: () => "vibrate" in navigator && navigator.maxTouchPoints > 0,
  numero: () => "setAppBadge" in navigator && !!inApp(),
  publicado: () => process.env.NODE_ENV === "production" && "serviceWorker" in navigator,
};
export const fits = (x) => !x.only || CAN[x.only]();

const plain = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const indexOf = (topics) => topics.flatMap((t) => [
  { topic: t.id, name: t.name, where: t.section, words: t.text },
  ...t.groups.flatMap((g) => g.items.map((i) => ({ topic: t.id, item: i.id, show: i.show, only: i.only, name: i.name, where: t.name, words: `${g.title} ${i.text || ""}` }))),
  ...(t.extra || []).map(([item, name, words]) => ({ topic: t.id, item, name, where: t.name, words })),
  ...(t.words || []).map((w) => ({ topic: t.id, name: w, where: t.name, words: "" })),
]).map((x) => ({ ...x, a: plain(x.name), b: plain(`${x.name} ${x.words} ${x.where}`) }));

/** Todas as palavras precisam aparecer; quem casa pelo nome vem primeiro. */
/** elsewhere: [{ name, words, where, href }], o que mora em outra tela. */
export function makeSearch(topics, elsewhere = []) {
  const INDEX = [...indexOf(topics), ...elsewhere.map((x) => ({ ...x, a: plain(x.name), b: plain(`${x.name} ${x.words} ${x.where}`) }))];
  return (query) => {
  const terms = plain(query).split(/\s+/).filter(Boolean);
  return INDEX.filter((x) => terms.every((w) => x.b.includes(w)))
    .sort((x, y) => y.a.includes(terms[0]) - x.a.includes(terms[0])).slice(0, 12);
  };
}

/** O que se procura em Configurações, mas mora em outra tela. */
export const ELSEWHERE = [
  ["Documentos", "rg cnh selfie comprovante contrato termo baixar", "Documentos e dados", "/autonomo/documentos"], ["LGPD e autorizações", "privacidade direitos consentimento encarregado dados sensíveis cpf", "Documentos e dados", "/autonomo/documentos?aba=lgpd"],
  ["Dados pessoais", "nome apelido documento foto", "Perfil", "/autonomo/perfil#dados"], ["Celular, e-mail e endereço", "contato telefone cep", "Perfil", "/autonomo/perfil#dados"],
  ["Contato de emergência", "sos ajuda", "Perfil", "/autonomo/perfil#dados"], ["Chave Pix", "recebimento banco repasse trocar", "Ganhos", "/autonomo/ganhos"],
  ["Extrato e comprovantes", "repasses planilha informe", "Ganhos", "/autonomo/ganhos?aba=extrato"], ["Distância, valor e funções", "filtros missões dias horário vagas lugares", "Missões", "/autonomo/missoes?filtros=1"],
].map(([name, words, where, href]) => ({ name, words, where, href }));
