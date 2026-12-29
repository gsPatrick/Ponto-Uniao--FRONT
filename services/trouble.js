/**
 * Problemas de mentira, para ver como cada tela se comporta quando algo dá errado.
 * Só existe na demonstração: com a API ligada, quem responde é ela, com os mesmos códigos.
 * Aí sobram dois, de verdade: "carregar" (nada chegou) e "velho" (mostra o de antes). Vêm de services/live/base.js.
 */
import { LIVE } from "@/lib/api";
import { holdNotice } from "@/lib/notify";
import CONFLICTS from "@/services/conflicts";
import { sampleOn, withSample } from "@/services/sample";
import { onBase, readAgain, statusNow } from "@/services/live/base";

const KEY = "ponto.problema";
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const fail = (code, status, message, extra) => Object.assign(new Error(message), { code, status, ...extra });

export const TROUBLES = [
  { id: "mudou", name: "Alguém foi mais rápido", text: "A ação é recusada: a missão lotou, a recarga já foi resolvida." },
  { id: "servidor", name: "Erro do sistema", text: "A ação falha e dá para tentar de novo.", make: () => fail("interno", 500, "Algo deu errado do nosso lado. Tente de novo em instantes.") },
  { id: "sessao", name: "Sessão vencida", text: "Pede para entrar de novo.", make: () => fail("sem-sessao", 401, "Entre na sua conta para continuar.") },
  { id: "permissao", name: "Sem permissão", text: "O papel da pessoa mudou enquanto ela usava.", make: () => fail("sem-permissao", 403, "Você não tem permissão para isso.") },
  { id: "limite", name: "Muitas tentativas", text: "Pede para esperar antes de repetir.", make: () => fail("limite", 429, "Muitas tentativas. Espere um pouco.", { wait: 30000 }) },
  { id: "carregar", name: "Tela que não abre", text: "Os dados não chegam." },
  { id: "velho", name: "Dados de antes", text: "Abre com o que estava guardado no aparelho." },
  { id: "fila", name: "Recusada depois", text: "O que foi feito sem internet não é aceito quando ela volta." },
];
const subs = new Set();
export const getTrouble = () => { if (sampleOn()) return ""; if (LIVE) return statusNow(); try { return sessionStorage.getItem(KEY) || ""; } catch { return ""; } };
export function setTrouble(id) { if (LIVE) { if (!id && statusNow()) holdNotice(readAgain()); return; } try { if (id) sessionStorage.setItem(KEY, id); else sessionStorage.removeItem(KEY); } catch {} subs.forEach((f) => f()); }
export const subscribe = withSample(LIVE ? (fn) => onBase(fn) : (fn) => { subs.add(fn); return () => subs.delete(fn); });

/** O que a API responderia quando a situação mudou. Cada ação tem o seu, em services/conflicts. */
export const conflictOf = (name) => { const [code, message, status = 409] = CONFLICTS[name] || ["situacao", "A situação mudou. Atualize e veja como ficou."]; return fail(code, status, message); };
export async function trouble(name) {
  if (LIVE) return;
  const id = getTrouble();
  const make = id === "mudou" ? () => conflictOf(name) : TROUBLES.find((t) => t.id === id)?.make;
  if (!make) return;
  await wait(600);
  throw make();
}

/** "Buscar de novo": lê tudo outra vez e devolve se deu certo. A espera curta deixa ver que buscou. */
export const lookAgain = async () => { const [ok] = await Promise.all([LIVE ? readAgain() : true, wait(700)]); return ok; };
