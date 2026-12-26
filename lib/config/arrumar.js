/**
 * O que chega da API ou deste aparelho, pronto para a tela: só as chaves daqui, sem null e sem contato quebrado.
 * Contato que não funcionaria vira vazio, e a tela o esconde: botão que não abre nada é pior do que nenhum.
 */
import { arrumarAjuda } from "./ajuda.js";
import { arrumarAvisos } from "./avisos.js";
import { arrumarComunidade } from "./comunidade.js";
import { arrumarDocumentos } from "./documentos.js";
import INICIAL from "./inicial.js";
import { arrumarListas } from "./listas.js";

const DDD = "[1-9][1-9]";
const REDES = { instagram: ["Instagram", "instagram.com"], facebook: ["Facebook", "facebook.com"], linkedin: ["LinkedIn", "linkedin.com"], youtube: ["YouTube", "youtube.com"], tiktok: ["TikTok", "tiktok.com"], x: ["X", "x.com"] };
export const nomeDaRede = (id) => REDES[id]?.[0] ?? "";

// eslint-disable-next-line no-control-regex
const INVISIVEL = /[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060\ufeff]/g;
const texto = (v) => (typeof v === "string" ? v.replace(INVISIVEL, " ").trim() : "");
const numeros = (v) => texto(v).replace(/\D/g, "");
/** Sempre com o 55: sem ele, o endereço da conversa não abre. */
export function whatsapp(v) {
  const n = numeros(v);
  if (new RegExp(`^55${DDD}\\d{8,9}$`).test(n)) return n;
  return new RegExp(`^${DDD}\\d{8,9}$`).test(n) ? `55${n}` : "";
}
export function telefone(v) { const n = numeros(v); return new RegExp(`^(${DDD}\\d{8,9}|0800\\d{6,7})$`).test(n) ? n : ""; }
export function email(v) {
  const e = texto(v).toLowerCase();
  return e.length <= 254 && /^[^\s@<>"?&]+@[^\s@<>"?&]+\.[a-z]{2,}$/.test(e) && !/@(.+\.)?(exemplo|example)\./.test(e) ? e : "";
}
function rede(r) {
  const dominio = REDES[r?.rede]?.[1];
  try {
    const u = new URL(r.url);
    return dominio && u.protocol === "https:" && !u.username && !u.port && (u.hostname === dominio || u.hostname.endsWith(`.${dominio}`)) ? [{ rede: r.rede, url: u.href }] : [];
  } catch { return []; }
}
/** Só os campos de texto do inicial. O que não veio fica como no inicial; o que veio vazio fica vazio. */
const campos = (base, v) => Object.fromEntries(Object.entries(base).map(([k, antes]) => [k, v?.[k] === undefined || typeof antes !== "string" ? antes : texto(v[k])]));

export default function arrumar(v) {
  const { contatos: c } = v ?? {}, p = campos(INICIAL.privacidade, v?.privacidade);
  const socorro = Array.isArray(v?.suporte?.emergencia) ? v.suporte.emergencia.filter((e) => e?.id && texto(e.name) && /^\d{3,11}$/.test(e.number)) : [];
  const ajuda = arrumarAjuda(v, texto);
  return {
    versao: String(v?.versao ?? ""),
    contatos: { ...campos(INICIAL.contatos, c), whatsapp: whatsapp(c?.whatsapp), telefone: telefone(c?.telefone), email: email(c?.email), redes: Array.isArray(c?.redes) ? c.redes.flatMap(rede) : [] },
    empresa: ((e) => ({ ...e, nomeDaTaxa: e.nomeDaTaxa || INICIAL.empresa.nomeDaTaxa }))(campos(INICIAL.empresa, v?.empresa)),
    papeis: Object.fromEntries(Object.entries(INICIAL.papeis).map(([id, base]) => { const x = campos(base, v?.papeis?.[id]); return [id, { ...x, titulo: x.titulo || base.titulo }]; })),
    privacidade: { ...p, email: email(p.email) },
    legal: { minuta: v?.legal?.minuta !== false },
    comunidade: arrumarComunidade(v?.comunidade, texto),
    documentos: arrumarDocumentos(v?.documentos, texto),
    ...arrumarListas(v, texto),
    ...ajuda,
    avisos: arrumarAvisos(v?.avisos),
    // Sem nenhum telefone de emergência, a tela de socorro ficaria vazia.
    suporte: { ...ajuda.suporte, emergencia: socorro.length ? socorro : INICIAL.suporte.emergencia },
  };
}
