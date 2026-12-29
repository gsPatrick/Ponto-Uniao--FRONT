/** O que a caixa de entrada do admin sabe sobre cada tipo de pedido. Nada aqui grava nem conhece a tela. */
import { attachText } from "@/lib/attach";
import { waitOf } from "@/lib/admin/queues";
import { has } from "@/lib/search";

/** O instante da API na hora do aparelho, como a conversa lê: 2026-12-25T14:30. */
export const stampOf = (at) => { const d = new Date(at); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };

/** Acidente vem antes de tudo na lista. fila: a de lib/admin/queues.js. */
export const TYPES = [
  { id: "acidente", fila: "seguro", name: "Acidentes", one: "Relato de acidente", icon: "heart" },
  { id: "suporte", fila: "suporte", name: "Suporte", one: "Suporte", icon: "chat" },
  { id: "dados", fila: "lgpd", name: "Dados pessoais", one: "Pedido sobre dados", icon: "lock" },
  { id: "conta", fila: "contas", name: "Revisão da conta", one: "Revisão da conta", icon: "user" },
];
export const typeOf = (id) => TYPES.find((t) => t.id === id);
export const TABS = [["esperando", "Esperando"], ["respondidos", "Respondidos"], ["encerrados", "Encerrados"]];
export const tabOf = (p) => (p.situacao === "encerrado" ? "encerrados" : p.situacao === "respondido" ? "respondidos" : "esperando");
/** Quem escreveu: a empresa vai junto quando fala por ela. */
export const fromText = (p) => (p.de?.empresa ? `Gestor de ${p.de.empresa.nome}` : "Autônomo");
export const messagesOf = (p) => [{ de: "voce", texto: p.texto, em: p.data, ...(p.anexos?.length && { anexos: p.anexos }) }, ...(p.conversa || [])].filter((m) => m.texto || m.anexos?.length);
export const lastText = (p) => { const m = messagesOf(p).at(-1); return m ? m.texto || attachText(m.anexos) : p.assunto; };
const late = (p) => waitOf(p).late, first = (p) => p.tipoDaCaixa === "acidente" && tabOf(p) === "esperando";
/** Esperando: acidente, o que passou do prazo e o mais antigo. Nas outras abas, o que mudou por último. */
export const inbox = (all, { tab, kind, query }) => all
  .filter((p) => tabOf(p) === tab && (kind === "todos" || p.tipoDaCaixa === kind) && (!query.trim() || has(`${p.nome} ${p.de?.empresa?.nome || ""} ${p.assunto} ${p.texto}`, query)))
  .sort((a, b) => (tab === "esperando" ? first(b) - first(a) || late(b) - late(a) || a.desde.localeCompare(b.desde) : (b.mudouEm || b.desde).localeCompare(a.mudouEm || a.desde)));

/** Respostas prontas: [nome do botão, texto]. {nome} e {dias} são trocados na hora. Entram no campo e ainda dá para mudar. */
const READY = {
  suporte: [
    ["Vou verificar", "Oi, {nome}. Recebi a sua mensagem e já estou verificando. Volto a falar com você por aqui."],
    ["Pedir um print", "Oi, {nome}. Você pode me mandar um print da tela? Toque em Anexar, aqui mesmo na conversa."],
    ["Já resolvi", "Oi, {nome}. Está resolvido. Se aparecer de novo, responda aqui que eu vejo na hora."],
    ["Conferir o cadastro", "Oi, {nome}. Confira se os seus dados estão certos em Configurações. Se algo estiver diferente, me conte aqui o que precisa mudar."],
  ],
  acidente: [
    ["Como você está?", "Oi, {nome}. Recebi o seu relato. Como você está agora? Já teve atendimento médico?"],
    ["Pedir documentos", "Oi, {nome}. Para seguir com o seu relato, me mande por aqui uma foto dos papéis do atendimento: receita, atestado ou nota."],
    ["Em andamento", "Oi, {nome}. O seu relato está em andamento. Assim que houver novidade, escrevo aqui."],
  ],
  dados: [
    ["Recebi o pedido", "Oi, {nome}. Recebi o seu pedido sobre os seus dados. A resposta completa chega aqui em até {dias}, contados do envio."],
    ["Onde baixar", "Oi, {nome}. Você pode baixar uma cópia dos seus dados em Configurações, no assunto Privacidade. Se faltar algo, me diga o quê."],
    ["Já fiz", "Oi, {nome}. O que você pediu sobre os seus dados está feito."],
  ],
  conta: [["Pedir detalhes", "Oi, {nome}. Me conte com mais detalhes o que aconteceu. Se tiver um documento ou uma foto, pode anexar aqui."], ["Em análise", "Oi, {nome}. O seu pedido está em análise. A resposta chega aqui."]],
};
export const readyFor = (p, dias) => (READY[p.tipoDaCaixa] || []).map(([name, text]) => [name, text.replace("{nome}", p.nome.split(" ")[0]).replace("{dias}", `${dias}\u00a0${dias === 1 ? "dia" : "dias"}`)]);
/** O texto pronto nunca apaga o que já foi escrito: troca outro pronto, ou entra depois. */
export function addReady(now, text, all) {
  const t = now.trim();
  return !t || all.some(([, x]) => x === t) ? text : t.includes(text) ? now : `${t}\n\n${text}`;
}

/* Camisetas */
export const SHIRT_TABS = [["pagamento", "Pix para conferir"], ["analise", "Fotos para conferir"], ["pedida", "Para separar"], ["separada", "Para enviar"], ["pronta", "A caminho"], ["entregue", "Entregues"], ["recusada", "Recusadas"]];
const STEP = { pagamento: ["pedida", "Confirmar o Pix", "confirmadas"], analise: ["entregue", "Aprovar camiseta", "aprovadas"], pedida: ["separada", "Marcar como separada", "separadas"], separada: ["pronta", "Marcar como enviada", "enviadas"], pronta: ["entregue", "Marcar como entregue", "entregues"] };
/** { para, action, many } da próxima etapa, ou null. Para retirar, "enviada" vira "pronta para retirar". */
export function nextStep(c) {
  const s = STEP[c.estado]; if (!s) return null;
  return c.estado === "separada" && c.modo === "retirada" ? { para: s[0], action: "Marcar como pronta para retirar", many: "prontas para retirar" } : { para: s[0], action: s[1], many: s[2] };
}
export const shirtText = (c) => (c.modo === "foto" ? "Já tem, enviou foto" : `Tamanho ${c.tamanho}, ${c.modo === "entrega" ? "receber em casa" : "retirar"}`);
export const stateText = (c) => (c.estado === "pronta" && c.modo === "retirada" ? "Pronta para retirar" : { pagamento: "Pix para conferir", analise: "Foto para conferir", pedida: "Pedida", separada: "Separada", pronta: "A caminho", entregue: "Entregue", recusada: "Recusada" }[c.estado]);
