/** A ida a uma tela com a recarga do Next no meio (test/apoio/ir.mjs). Com navegador de verdade: regressao/abertura.spec.js. */
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { test } from "node:test";
import { irPara } from "../apoio/ir.mjs";

const INICIO = "http://localhost:9800/autonomo", GANHOS = "http://localhost:9800/autonomo/ganhos", ENTRAR = "http://localhost:9800/entrar";
/** Página de mentira: cada ida segue um roteiro de pedidos ("pede"), telas abertas ("abre") e, no fim, talvez um erro. */
function pagina(aberta, ...idas) {
  let url = aberta, n = 0; const quadro = { url: () => url }, p = new EventEmitter();
  return Object.assign(p, { url: () => url, idas: () => n, mainFrame: () => quadro, waitForLoadState: async () => {}, async goto() {
    for (const [o, valor, doServidor] of idas[n++] || []) {
      if (o === "erro") throw new Error(valor);
      const pedir = () => p.emit("request", { url: () => valor, isNavigationRequest: () => true, redirectedFrom: () => (doServidor ? {} : null) });
      if (o === "pede") pedir(); else if (o === "depois") setImmediate(pedir);
      else { url = valor; p.emit("framenavigated", quadro); }
    }
  } });
}
const CHEGA = [["pede", GANHOS], ["abre", GANHOS]], RECARGA = [["pede", GANHOS], ["pede", INICIO], ["abre", GANHOS], ["abre", INICIO]]; // a ordem gravada no caso real
const vai = async (...a) => { const p = pagina(...a); await irPara(p, "/autonomo/ganhos", { espera: 50 }); return [p.url(), p.idas(), p.listenerCount("request")]; };

test("recarga do Next leva de volta para a tela anterior: pede de novo e chega", async () => {
  assert.deepEqual(await vai(INICIO, RECARGA, CHEGA), [GANHOS, 2, 0]);
  assert.deepEqual(await vai(INICIO, [["pede", GANHOS], ["pede", INICIO], ["erro", "net::ERR_ABORTED"]], CHEGA), [GANHOS, 2, 0]);
  assert.deepEqual(await vai(INICIO, [["pede", GANHOS], ["depois", INICIO], ["erro", "net::ERR_ABORTED"]], CHEGA), [GANHOS, 2, 0]); // 25/12/2026: o sinal vinha depois do cancelamento
  assert.deepEqual(await vai(INICIO, RECARGA, RECARGA, CHEGA), [INICIO, 2, 0]); // só uma vez
});
test("desvio do produto para a tela anterior reprova na primeira ida", async () => {
  for (const [nome, ida] of Object.entries({
    "sem pedir a página": [...CHEGA, ["abre", INICIO]], "pedindo a página": [...CHEGA, ["pede", INICIO], ["abre", INICIO]],
    "pelo servidor": [["pede", GANHOS], ["pede", INICIO, true], ["abre", INICIO]], "para outra tela": [...CHEGA, ["pede", ENTRAR], ["abre", ENTRAR]],
  })) assert.deepEqual(await vai(INICIO, ida, CHEGA), [ida.at(-1)[1], 1, 0], nome);
});
test("erro sem o sinal da recarga passa adiante, e chegar ou reabrir a mesma tela é uma ida só", async () => {
  for (const e of ["net::ERR_ABORTED", "net::ERR_CONNECTION_REFUSED"]) await assert.rejects(vai(INICIO, [["erro", e]], CHEGA), new RegExp(e));
  assert.deepEqual(await vai("about:blank", CHEGA), [GANHOS, 1, 0]);
  assert.deepEqual(await vai(GANHOS, CHEGA), [GANHOS, 1, 0]);
});
