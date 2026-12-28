/**
 * Primeiros passos: o que o dono precisa preencher para o sistema abrir, do zero. Uma lista só para a página, o cartão do Início e as perguntas do primeiro acesso.
 *   need   sem isto, não dá para abrir. Os outros já vêm prontos e só pedem uma olhada
 *   ask    dá para responder na hora, em components/admin/AdminStart/StartSetup.js
 *   check  já tem valor de fábrica: fica pronto quando a pessoa diz que está certo (settings.conferidos)
 */
import { LEGAL, phrases } from "@/lib/admin/content";

const sys = (topico) => `/admin/sistema?topico=${topico}`;
const has = (...v) => v.every((x) => !!String(x ?? "").trim());
/** Quantas partes marcadas ainda faltam em um texto legal. */
export const blanksOf = (doc) => phrases(doc).reduce((n, [, , t]) => n + (t.match(/\[\[/g)?.length ?? 0), 0);

/** see(id): o conteúdo de agora. values: as regras. checked: os que a pessoa já conferiu. */
export function startOf(see, values, checked = []) {
  const firm = see("empresa"), talk = see("contatos"), care = see("privacidade"), cover = see("seguro"), left = LEGAL.reduce((n, [id]) => n + blanksOf(see(`legal.${id}`)), 0);
  const seen = (id) => ({ check: true, done: checked.includes(id) });
  return [
    { id: "empresa", need: true, ask: true, icon: "store", name: "Dados da empresa", text: "Razão social, CNPJ e endereço. Vão nos termos e nas faturas.", href: sys("contatos"), done: has(firm.razao, firm.cnpj, firm.endereco) },
    { id: "contato", need: true, ask: true, icon: "phone", name: "Contato do suporte", text: "WhatsApp, e-mail e horário para falar com você.", href: sys("contatos"), done: has(talk.whatsapp, talk.email, talk.horario) },
    { id: "dados", need: true, ask: true, icon: "lock", name: "Quem cuida dos dados", text: "A lei de proteção de dados pede um responsável.", href: sys("contatos"), done: has(care.encarregado, care.email) },
    { id: "pix", need: true, ask: true, icon: "wallet", name: "Chave Pix para receber", text: "É para onde a empresa paga a recarga.", href: `${sys("taxas")}#chave`, done: values.MONEY_MODE === "automatico" || has(values.PAY_TO?.chave, values.PAY_TO?.titular, values.PAY_TO?.banco) },
    { id: "taxas", need: true, ask: true, icon: "chart", name: "Taxas e dia do Pix", text: "Quanto você ganha e quando as pessoas recebem.", href: sys("taxas"), ...seen("taxas") },
    { id: "valores", need: true, ask: true, icon: "list", name: "Funções e valor da hora", text: "Quais funções abrir e quanto cada uma paga.", href: sys("funcoes"), ...seen("valores") },
    { id: "termos", need: true, icon: "edit", name: "Partes que faltam nos termos", text: left ? `${left} ${left === 1 ? "parte espera" : "partes esperam"} a resposta do advogado.` : "Todas preenchidas.", href: sys("textos"), done: !left },
    { id: "advogado", need: true, icon: "shield", name: "Aprovação do advogado", text: "Até lá, as páginas avisam que o texto é uma minuta.", href: sys("textos"), done: !see("legal.situacao").minuta },
    { id: "missoes", icon: "clock", name: "Missões e horários", text: "Duração, lugares, entrada e saída.", href: sys("missoes"), ...seen("missoes") },
    { id: "presenca", icon: "calendar", name: "Presença, faltas e suspensões", text: "Prazos para confirmar e o que acontece com quem falta.", href: sys("presenca"), ...seen("presenca") },
    { id: "seguidas", icon: "block", name: "Limite de missões seguidas", text: "Pergunte ao advogado quantas podem ser no mesmo lugar.", href: sys("seguidas"), ...seen("seguidas") },
    { id: "documentos", icon: "doc", name: "Documentos do cadastro", text: "O que pedir de quem trabalha e das empresas.", href: sys("documentos"), ...seen("documentos") },
    { id: "arquivos", icon: "disk", name: "Guarda dos documentos", text: "Por quanto tempo guardar depois que a conta sai.", href: sys("arquivos"), ...seen("arquivos") },
    ...(values.COURSES ? [{ id: "cursos", icon: "book", name: "Cursos", text: "Leia o que cada curso ensina antes de abrir.", href: sys("cursos"), ...seen("cursos") }] : []),
    ...(values.INSURANCE ? [{ id: "seguro", icon: "shield", name: "Seguro de acidentes", text: "Contrate e marque como valendo, ou desligue em Partes ligadas.", href: sys("seguro"), done: cover.valendo === true }] : []),
    { id: "avisos", icon: "bell", name: "E-mails e avisos", text: "O que o sistema envia sozinho.", href: sys("avisos"), ...seen("avisos") },
    { id: "equipe", icon: "team", name: "Quem mais entra no painel", text: "Dê acesso a quem vai ajudar você.", href: sys("donos"), ...seen("equipe") },
  ];
}
export const missingOf = (list) => list.filter((x) => x.need && !x.done);
