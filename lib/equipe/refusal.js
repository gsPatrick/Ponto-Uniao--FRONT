/** Motivos prontos para não aceitar um documento ou uma carteira, iguais aos da API (config/conteudo/recusas.js). text é o que a pessoa lê. */
const NEUTRAL = "Não conseguimos aceitar este documento. Fale com o suporte para saber o que fazer.";
export const REFUSALS = {
  envio: [
    { id: "ilegivel", name: "Ilegível", text: "Não deu para ler o arquivo. Envie de novo, com a imagem inteira e nítida." },
    { id: "arquivo-errado", name: "Arquivo errado", text: "O arquivo não é o documento que pedimos. Confira e envie de novo." },
    { id: "incompleto", name: "Incompleto", text: "Falta uma parte do documento. Envie de novo, com todas as páginas." },
  ],
  fraude: [{ id: "suspeita", name: "Suspeita de fraude", text: NEUTRAL }, { id: "adulterado", name: "Documento adulterado", text: NEUTRAL }],
};
export const refusalOf = (group, id) => REFUSALS[group]?.find((r) => r.id === id);
/** A regra "Suspeita de fraude bloqueia reservas da conta toda". Começa em Sim. */
export const fraudLocks = (values) => values?.FRAUD_BLOCKS_ACCOUNT !== false;

export const NOTE_MIN = 10;
export const NO_REASON = { id: "", more: "", note: "", sure: false };
export const reasonReady = (group, r) => !!refusalOf(group, r.id) && (group === "envio" || (r.note.trim().length >= NOTE_MIN && r.sure));
/** O que a pessoa vai ler, com o complemento quando é erro de envio. */
export const reasonText = (group, r) => [refusalOf(group, r.id)?.text, group === "envio" && r.more.trim()].filter(Boolean).join(" ");
