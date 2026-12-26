/** Um arquivo, do aparelho para a API: pede o lugar, manda o conteúdo. */
import { api } from "@/lib/api";

/** O que os campos de arquivo guardam: { file } do documento, ou { src } da foto já reduzida. */
const blobOf = async (photo) => (photo instanceof Blob ? photo : photo.file && !photo.src ? photo.file : (await fetch(photo.src)).blob());
/** ask: ["POST", "/cadastro/arquivos", { papel }]. Devolve o que a API respondeu ao receber. */
export async function sendTo(area, ask, photo) {
  const file = await blobOf(photo), [method, path, body] = ask;
  const place = await api(method, path, body, { area });
  if (place.maximoMb && file.size > place.maximoMb * 2 ** 20) throw Object.assign(new Error(`O arquivo passa de ${place.maximoMb} MB. Escolha um menor.`), { code: "arquivo", status: 400 });
  const sent = await api(place.metodo || "PUT", place.enviarPara.replace(/^(\/api)?\/v1/, ""), file, { area });
  return { id: place.id, ...sent };
}
