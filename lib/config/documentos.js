/**
 * Os documentos que a equipe pede, no formato de GET /v1/config (API/src/config/conteudo/documentos.js). Uma só lista para o autônomo e para a empresa.
 * exigido: sem ele, o cadastro não segue. ligado: false só existe na demonstração, para dar nome ao que já foi enviado; a API manda só os ligados.
 * do: os papéis de arquivo do cadastro que valem por ele. O criado no painel tem um só, "doc:<id>".
 */
const doc = (id, name, tipo, hint, text, more) => ({ id, name, hint, text: text || hint, tipo, icon: "doc", do: [], exigido: !!more?.do, ligado: true, ...more });
const DOCUMENTOS = {
  autonomo: [
    doc("identidade", "Documento com foto", "Documento de identidade", "RG ou CNH, com tudo legível.", "RG ou CNH, frente e verso, com tudo legível.", { do: ["frente", "verso"] }),
    doc("selfie", "Selfie", "Foto do rosto", "Seu rosto de frente, sem boné nem óculos escuros.", "", { do: ["selfie"], photo: true, icon: "user" }),
    doc("endereco", "Comprovante de endereço", "Comprovante de endereço", "Conta de luz, água ou telefone dos últimos três meses."),
    doc("alimentos", "Curso de manipulação de alimentos", "Certificado", "O certificado com o seu nome.", "Se você já tem o certificado, envie. Algumas lojas pedem."),
  ],
  empresa: [
    doc("contrato-social", "Contrato social", "Contrato social", "A última versão registrada.", "", { do: ["contrato"] }),
    doc("responsavel", "Documento do responsável", "Documento de identidade", "RG ou CNH de quem assina pela empresa.", "", { do: ["frente", "verso"], icon: "user" }),
    doc("procuracao", "Procuração", "Procuração", "Se quem usa a conta não for sócio da empresa.", "Só se quem usa a conta não for sócio da empresa.", { do: ["procuracao"] }),
  ],
};
export default DOCUMENTOS;
/** Sempre exigidos: provam quem é a pessoa. O painel não muda, e um valor estranho guardado no aparelho também não. */
const SEMPRE = ["identidade", "selfie", "responsavel"];
/** Pode ser opcional, mas não some: sem a procuração, o procurador não teria como publicar. */
const NUNCA_SAI = ["procuracao"];
const BASE = Object.values(DOCUMENTOS).flat();

export function arrumarDocumentos(v, texto) {
  const um = (d) => {
    const base = BASE.find((b) => b.id === d.id), sempre = SEMPRE.includes(d.id), name = texto(d.name) || base?.name;
    if (!name) return [];
    const pedido = d.uso ?? (d.ligado === false ? "desligado" : d.exigido ? "exigido" : "opcional");
    const uso = sempre ? "exigido" : pedido === "desligado" && NUNCA_SAI.includes(d.id) ? "opcional" : pedido;
    return [{ id: d.id, name, hint: texto(d.hint), text: texto(d.text) || texto(d.hint), tipo: texto(d.tipo) || name, icon: base?.icon ?? "doc", do: base?.do ?? [], ...(d.photo && { photo: true }), ligado: uso !== "desligado", exigido: uso === "exigido" }];
  };
  return Object.fromEntries(Object.entries(DOCUMENTOS).map(([area, inicial]) => {
    if (!Array.isArray(v?.[area])) return [area, inicial];
    const lista = v[area].filter((d) => typeof d?.id === "string" && d.id).flatMap(um);
    return [area, [...inicial.filter((d) => SEMPRE.includes(d.id) && !lista.some((x) => x.id === d.id)), ...lista]];
  }));
}
/** Os papéis de arquivo deste documento no cadastro. */
export const papersOf = (d) => (d.do.length ? d.do : [`doc:${d.id}`]);
/** A procuração só entra quando quem abre a conta não é sócio. */
export const asked = (list, d) => list.filter((x) => x.ligado && (x.id !== "procuracao" || d.vinculo === "procurador"));
