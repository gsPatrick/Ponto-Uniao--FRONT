/** Os documentos que valem agora e os do dia em que um cadastro começou. A fonte é services/config.js. */
import { asked, papersOf } from "@/lib/config/documentos";
import { configAt, configNow } from "@/services/config";

export { papersOf };
export const docsNow = (area) => configNow().documentos[area];
/** Só os ligados do dia em que o rascunho começou: quem está no meio não é pego de surpresa. */
export const signupDocs = (area, d) => asked(d.pedidos ? [...d.pedidos, ...docsNow(area).filter((x) => x.id === "procuracao" && !d.pedidos.some((y) => y.id === x.id))] : configAt(d.comeco).documentos[area], d); // com a API, a lista vem no cadastro; a procuração entra assim que a pessoa a marca
/** Os papéis de arquivo sem os quais o cadastro não segue. */
export const neededPapers = (area, d) => signupDocs(area, d).filter((x) => x.exigido).flatMap(papersOf);
/** Os documentos que chegaram inteiros, para a conta nova: { id: "ok" }. */
export const sentDocs = (area, d) => Object.fromEntries(signupDocs(area, d).filter((x) => papersOf(x).every((p) => d.arquivos[p])).map((x) => [x.id, "ok"]));
/** O campo de um arquivo que só o painel conhece ("doc:<id>"): { label, hint, photo }. */
export function paperOf(area, d, paper) { const x = signupDocs(area, d).find((y) => papersOf(y).includes(paper)); return { label: x?.name || "Documento", hint: x?.hint || "Com tudo legível.", photo: !!x?.photo }; }
