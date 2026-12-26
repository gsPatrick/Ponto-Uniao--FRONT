/**
 * Pedidos de suporte e a conversa de cada um. Nada aqui conhece a tela.
 *
 * settings.chamados: { id, tipo, assunto, texto, onde, data } e, depois da primeira
 * resposta, situacao e conversa: [{ de: "voce" | "suporte", texto, em, auto, anexos }].
 * anexos: [{ id, tipo, nome, tamanho }], no pedido e em cada mensagem. O conteúdo fica em services/attachments.
 * As outras telas continuam gravando só o começo; o que falta vale "enviado", sem respostas.
 */
import { AJUDA } from "@/lib/config/ajuda";
import { attachText } from "@/lib/attach";
import { clock, today } from "@/lib/missions";
import { dropAttachments } from "@/services/attachments";

/** Os nomes estão em useConfig().suporte.situacoes: a equipe troca o nome, nunca a situação. */
export const stageOf = (c) => (AJUDA.suporte.situacoes[c.situacao] ? c.situacao : "enviado");
export const isOpen = (c) => c.stage !== "encerrado";
export const stamp = () => { const d = new Date(); return `${today()}T${clock(d.getHours() + d.getMinutes() / 60)}`; };

/** Mensagens na ordem: o texto do pedido e o que veio depois. */
export const talkOf = (c) => [{ de: "voce", texto: c.texto, em: c.data, ...(c.anexos?.length && { anexos: c.anexos }) }, ...(c.conversa || [])].filter((m) => m.texto || m.anexos?.length);
/** A última mensagem em uma linha, para a lista. */
export const lastText = (c) => { const m = talkOf(c).at(-1); return m?.texto || attachText(m?.anexos); };
const lastOf = (c) => talkOf(c).at(-1)?.em || c.data || "";

/**
 * Todos os pedidos, abertos primeiro e o mais recente no alto. O de seguro é
 * gravado junto dos pedidos sobre dados, mas quem responde é o suporte.
 */
export function ticketsOf({ chamados, pedidos }) {
  const insurance = pedidos.filter((p) => p.tipo === "seguro").map((p) => ({ assunto: "Seguro de acidentes", ...p, list: "pedidos" }));
  return [...chamados.map((c) => ({ ...c, list: "chamados" })), ...insurance]
    .map((c) => ({ ...c, assunto: c.assunto || "Pedido", stage: stageOf(c), last: lastOf(c), key: `${c.list}-${c.id}` }))
    .sort((a, b) => isOpen(b) - isOpen(a) || b.last.localeCompare(a.last));
}

/** Um pedido pela chave. Os que são sobre dados não entram na lista de Ajuda, mas têm a mesma conversa. */
export function findTicket(settings, key) {
  const law = settings.pedidos.find((p) => `pedidos-${p.id}` === key && p.tipo !== "seguro");
  return law ? { assunto: "Pedido sobre os dados", ...law, list: "pedidos", stage: stageOf(law), last: lastOf(law), key } : ticketsOf(settings).find((c) => c.key === key);
}

/** Muda um pedido onde ele está gravado. change recebe o pedido como está agora. */
export const editTicket = (store, { list, id }, change) => store.save({ [list]: store.get()[list].map((c) => (c.id === id ? { ...c, ...change(c) } : c)) });
export function dropTicket(store, { list, id }) {
  const old = store.get()[list].find((c) => c.id === id);
  const ok = store.save({ [list]: store.get()[list].filter((c) => c.id !== id) });
  if (ok !== false && old) dropAttachments(talkOf(old).flatMap((m) => m.anexos || []).map((a) => a.id));
  return ok;
}
export const say = (store, ticket, message, situacao) => editTicket(store, ticket, (c) => ({ situacao, conversa: [...(c.conversa || []), { em: stamp(), ...message }] }));

/** Demonstração: ninguém do outro lado, então a resposta diz isso. */
export const autoReply = (c) => ((c.conversa || []).some((m) => m.auto)
  ? "Sua mensagem entrou no pedido. No sistema real, quem está cuidando dele responde aqui."
  : `Recebemos seu pedido sobre “${c.assunto || "Pedido"}”. No sistema real, uma pessoa da equipe lê e responde aqui.`);
