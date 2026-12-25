/** Documentos que podem ser pedidos depois da aprovação. photo: tira ou escolhe uma foto; sem ele, aceita foto ou PDF. */
const DOCS = {
  autonomo: {
    identidade: { name: "Documento com foto", hint: "RG ou CNH, com tudo legível." },
    selfie: { name: "Selfie", hint: "Seu rosto de frente, sem boné nem óculos escuros.", photo: true },
    endereco: { name: "Comprovante de endereço", hint: "Conta de luz, água ou telefone dos últimos três meses." },
    alimentos: { name: "Curso de manipulação de alimentos", hint: "O certificado com o seu nome." },
  },
  empresa: {
    "contrato-social": { name: "Contrato social", hint: "A última versão registrada." },
    responsavel: { name: "Documento do responsável", hint: "RG ou CNH de quem assina pela empresa." },
    procuracao: { name: "Procuração", hint: "Se quem usa a conta não for sócio da empresa." },
  },
};
/** Um documento fora da lista também pode ser pedido: o nome escrito no pedido vale como título. */
export const docOf = (area, id) => DOCS[area][id] || { name: id, hint: "Com tudo legível." };

/** settings.docPedido: { doc, motivo, ate } e, depois do envio, situacao "analise", arquivo e enviado. recusado: o envio voltou, e motivo diz por quê. suporte: não dá para enviar outro agora, só falar com a equipe. */
export const inReview = (ask) => ask?.situacao === "analise";
/** Pedidos de exemplo, para o Simular. */
export const SAMPLE = {
  autonomo: { doc: "endereco", motivo: "O comprovante que temos é antigo." },
  empresa: { doc: "contrato-social", motivo: "O endereço da empresa mudou na Receita Federal." },
};
