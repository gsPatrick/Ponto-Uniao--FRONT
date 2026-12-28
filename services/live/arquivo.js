/** Um arquivo da API, aberto com a sessão de agora. Fica só na memória, enquanto a tela o mostra: nem o conteúdo nem o endereço são guardados no aparelho. */
import { areaOnApi } from "@/lib/api";
import { areaNow, ended } from "@/services/live/base";

const LONG = 120000, broken = (code, message, status) => Object.assign(new Error(message), { code, status });
/** O que a pessoa vê ou baixa. SHEET: as planilhas. */
export const SHEET = /^text\/csv$/;
const SHOWN = /^(image\/(jpeg|png|webp|gif|avif)|application\/pdf)$/;
/** endereco: o que veio da API, já com o prefixo do site. Devolve um File, ou lança { code, message, status }: "nao-existe" pede um endereço novo. */
export async function openFile(endereco, name = "Documento", accept = SHOWN) {
  if (!endereco) throw broken("nao-existe", "O arquivo não chegou ou não está mais guardado.", 404);
  let res, blob;
  try {
    res = await fetch(endereco, { credentials: "same-origin", cache: "no-store", headers: { "X-Area": areaOnApi(areaNow()) }, signal: AbortSignal.timeout(LONG) });
    if (res.ok) blob = await res.blob();
  } catch { throw broken("sem-rede", "Sem conexão. Confira a internet e tente de novo."); }
  if (res.status === 401) { ended(areaNow()); throw broken("nao-entrou", "Entre de novo para continuar.", 401); }
  if ([403, 404, 410].includes(res.status)) throw broken("nao-existe", "O arquivo não está mais neste endereço.", res.status);
  if (!res.ok) throw broken("arquivo", "O arquivo não abriu. Tente de novo.", res.status);
  const type = blob.type.split(";")[0];
  // Wi-Fi que pede login responde com uma página: não é o documento de ninguém.
  if (!blob.size || !accept.test(type)) throw broken("arquivo", "O arquivo não abriu. Tente de novo.");
  return new File([blob], `${name}.${type.split("/")[1].replace("jpeg", "jpg")}`, { type });
}
