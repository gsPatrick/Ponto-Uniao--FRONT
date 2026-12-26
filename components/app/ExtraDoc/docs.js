import { docsNow } from "@/lib/docs";

/** Um documento fora da lista também pode ser pedido: o nome escrito no pedido vale como título. */
export const docOf = (area, id) => docsNow(area).find((d) => d.id === id) || { name: id, hint: "Com tudo legível." };

/** settings.docPedido: { doc, motivo, ate } e, depois do envio, situacao "analise", arquivo e enviado. recusado: o envio voltou, e motivo diz por quê. suporte: não dá para enviar outro agora, só falar com a equipe. */
export const inReview = (ask) => ask?.situacao === "analise";
/** A situação de um documento na lista. O pedido da equipe vale mais do que a aprovação antiga: o anterior já não serve. */
export const STATE = { ok: "Aprovado", analise: "Em análise", falta: "Opcional, ainda não enviado" };
export function docNow(id, state, ask) {
  if (ask?.doc !== id) return { state, text: STATE[state] };
  if (inReview(ask)) return { state: "analise", text: STATE.analise };
  return { state: "falta", text: ask.suporte ? "Não aceito" : ask.recusado ? "Não aceito, envie outro" : "Pedido, ainda não enviado" };
}
/** Pedidos de exemplo, para o Simular. */
export const SAMPLE = {
  autonomo: { doc: "endereco", motivo: "O comprovante que temos é antigo." },
  empresa: { doc: "contrato-social", motivo: "O endereço da empresa mudou na Receita Federal." },
};
