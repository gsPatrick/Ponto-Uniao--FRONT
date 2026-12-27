/** O que o servidor usa para montar a página. Na demonstração, os valores iniciais; com a API, os dela, guardados por 1 minuto. */
import { LIVE } from "@/lib/api";
import arrumar from "./arrumar.js";
import INICIAL from "./inicial.js";

const ESPERA = 3000;
let boa = arrumar(INICIAL); // se a API cair, vale a última que respondeu

export default async function configDoServidor() {
  if (!LIVE || !process.env.API_URL) return boa;
  try {
    const res = await fetch(`${process.env.API_URL}/api/v1/config`, { next: { revalidate: 60 }, signal: AbortSignal.timeout(ESPERA) });
    if (res.ok) { const v = await res.json(); boa = { ...arrumar(v), regras: v.regras, funcoes: v.funcoes }; } // as regras do site também já saem certas no HTML
  } catch {}
  return boa;
}
/** Texto legal que ainda é minuta fica fora do Google, até a revisão do advogado. */
export async function legalMetadata(nome, id) { const c = await configDoServidor(); return { title: `${c.textos?.[id]?.title || nome} | Ponto União`, ...(c.legal.minuta && { robots: { index: false } }) }; }
