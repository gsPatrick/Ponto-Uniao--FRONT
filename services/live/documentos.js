/** Os documentos que a pessoa ou a empresa já enviou: a lista com as datas e os arquivos, abertos com a sessão de agora. */
import { openFile } from "@/services/live/arquivo";
import { resource } from "@/services/live/espiar";

export const DOCS = resource("/documentos");
const PART = { frente: "Frente", verso: "Verso", selfie: "Selfie", contrato: "Contrato", procuracao: "Procuração", arquivo: "Documento" };
export const paperNow = (id) => DOCS.now()?.enviados?.find((d) => d.id === id) ?? null;
/** [{ name, file }] de um documento. Lança se um deles não abrir. */
export async function openPapers(id) {
  await DOCS.load();
  const parts = paperNow(id)?.arquivos ?? [], names = parts.map((p) => PART[p.parte] ?? "Documento");
  if (!parts.length) return [{ name: PART.arquivo, file: await openFile("") }];
  return Promise.all(parts.map(async (p, i) => ({ name: names[i], file: await openFile(p.endereco, `${id}-${p.parte}`) })));
}
