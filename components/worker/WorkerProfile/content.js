/** Documentos do Perfil. As situações são de exemplo. */
/** O que a conta de exemplo já enviou. */
const SENT = {
  identidade: [["Tipo", "Documento de identidade"], ["Número", "•••••••00-0"], ["Emissão", "10/03/2021"], ["Validade", "10/03/2031"], ["Enviado em", "02/09/2026"], ["Aprovado em", "03/09/2026"]],
  selfie: [["Tipo", "Foto do rosto"], ["Comparada com", "Documento com foto"], ["Enviado em", "02/09/2026"], ["Aprovado em", "03/09/2026"]],
  endereco: [["Tipo", "Conta de luz"], ["Mês da conta", "Agosto de 2026"], ["Enviado em", "02/09/2026"], ["Aprovado em", "04/09/2026"]],
};
/** Os documentos da pessoa: os que a equipe pede agora e os que ela já enviou, mesmo desligados. `list`: useConfig().documentos.autonomo. */
export const documentsOf = (list, sent) => list.filter((d) => d.ligado || SENT[d.id] || sent[d.id])
  .map(({ id, name, text, icon }) => ({ id, name, text, icon, state: SENT[id] ? "ok" : "falta", ...(SENT[id] && { details: SENT[id] }) }));
