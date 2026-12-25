/** O relógio do teste sem tela: para em uma hora escolhida e só anda quando o teste manda. */
import { mock } from "node:test";
import { setImmediate as volta } from "node:timers/promises";

/** Quarta-feira, 10h em Brasília. Longe de meia-noite, virada de mês e feriado. */
export const PADRAO = "2026-12-09T10:00:00-03:00";
export function parar(quando = PADRAO) {
  process.env.TZ = "America/Sao_Paulo";
  mock.timers.reset();
  mock.timers.enable({ apis: ["Date", "setTimeout", "setInterval"], now: new Date(quando) });
}
export const andar = (ms) => mock.timers.tick(ms);
/** Espera uma ação que finge demora, sem demorar: o relógio anda até ela responder. */
export async function semDemora(acao) {
  let fim = false;
  const p = Promise.resolve(acao).finally(() => { fim = true; });
  p.catch(() => {});
  for (let i = 0; i < 100 && !fim; i++) { mock.timers.tick(100); await volta(); }
  if (!fim) throw new Error("A ação não respondeu em 10 segundos do relógio do teste.");
  return p;
}
