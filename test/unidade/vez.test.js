/** A fila do navegador: um por vez, na ordem de chegada. */
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, beforeEach, test } from "node:test";
import { encerrarFilhos, esperarVez, vigiar } from "../apoio/vez.mjs";

let pasta; const pastas = [];
beforeEach(() => { pasta = mkdtempSync(join(tmpdir(), "ponto-vez-")); pastas.push(pasta); });
after(() => pastas.forEach((p) => rmSync(p, { recursive: true, force: true })));
const MORTO = 2 ** 30; // acima do maior número de processo

test("quem chega depois espera quem está na frente soltar", async () => {
  const soltar = await esperarVez({ pasta, chegou: 1 }); const avisos = []; let voltas = 0;
  const segunda = await esperarVez({ pasta, chegou: 2, avisar: (n) => avisos.push(n), dormir: async () => { voltas += 1; if (voltas === 3) soltar(); } });
  assert.equal(voltas, 3); assert.deepEqual(avisos, [1]); segunda(); assert.deepEqual(readdirSync(pasta), []);
});
test("rodada que morreu sem soltar não segura a fila, e quem chega depois não passa na frente", async () => {
  writeFileSync(join(pasta, `${"1".padStart(15, "0")}-${MORTO}`), ""); writeFileSync(join(pasta, `${"9".padStart(15, "0")}-${process.pid}`), "");
  await esperarVez({ pasta, chegou: 5, dormir: async () => assert.fail("não devia esperar") });
});

/*
 * Rodada travada segurava a fila: 25/12/2026, um Chrome aberto que não respondia parou todas por 48 minutos. O processo estava vivo,
 * e a fila só soltava a vez de processo morto.
 */
const FILA = new URL("../apoio/vez.mjs", import.meta.url).href;
const abrirNode = (codigo) => spawn(process.execPath, ["--input-type=module", "-e", codigo], { stdio: ["ignore", "pipe", "inherit"] });
const existe = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
const sair = async (p) => { if (p.exitCode !== null || p.signalCode) return; const saiu = once(p, "exit"); p.kill("SIGKILL"); await saiu; };

test("rodada congelada na frente: a seguinte consegue a vez, avisa e não encerra o processo dela", async () => {
  const frente = abrirNode(`import { esperarVez } from ${JSON.stringify(FILA)}; const s = await esperarVez({ pasta: ${JSON.stringify(pasta)}, chegou: 1 }); setInterval(s.sinal, 5); console.log("tem a vez");`);
  try {
    await once(frente.stdout, "data"); frente.kill("SIGSTOP"); // vivo e sem responder
    const avisos = []; let voltas = 0;
    await esperarVez({ pasta, chegou: 2, limite: 20, avisar() {}, avisarParada: (p) => avisos.push(p), dormir: async () => { voltas += 1; assert.ok(voltas < 200, "a rodada congelada segurou a fila"); await new Promise(setImmediate); } });
    assert.deepEqual(avisos, [frente.pid]); assert.ok(existe(frente.pid));
  } finally { await sair(frente); }
});
test("rodada longa que segue dando sinal não perde a vez", async () => {
  const soltar = await esperarVez({ pasta, chegou: 1 }); let voltas = 0;
  await esperarVez({ pasta, chegou: 2, limite: 5, avisar() {}, avisarParada: () => assert.fail("passou na frente de quem estava andando"), dormir: async () => {
    voltas += 1; if (voltas === 50) return soltar();
    const antes = statSync(join(pasta, readdirSync(pasta)[0])).mtimeMs; // o relógio do arquivo precisa mudar de uma volta para a outra
    if (voltas % 3 === 0) do soltar.sinal(); while (statSync(join(pasta, readdirSync(pasta)[0])).mtimeMs === antes);
  } });
  assert.equal(voltas, 50);
});
test("senha de versão antiga, que não dá sinal, só sai da frente quando termina", async () => {
  const antiga = join(pasta, `${"1".padStart(15, "0")}-${process.pid}`); writeFileSync(antiga, ""); let voltas = 0;
  await esperarVez({ pasta, chegou: 2, limite: 3, avisar() {}, dormir: async () => { voltas += 1; if (voltas === 30) rmSync(antiga); } });
  assert.equal(voltas, 30);
});
test("sem progresso, a rodada se encerra uma vez; com progresso, a conta recomeça", () => {
  let segundo, travou = 0; const v = vigiar({ limite: 3, aoTravar: () => { travou += 1; }, cadaSegundo: (f) => { segundo = f; } });
  segundo(); segundo(); v.progresso(); segundo(); segundo(); assert.equal(travou, 0);
  segundo(); segundo(); segundo(); assert.equal(travou, 1);
});
test("encerrar a rodada leva o que ela abriu, mesmo o que ignora o pedido, e não toca no que é dos outros", async () => {
  const teimoso = 'process.on("SIGTERM", () => {}); setInterval(() => {}, 1000); console.log(process.pid);';
  const outro = abrirNode("setInterval(() => {}, 1000); console.log(1);"), rodada = abrirNode(`import { spawn } from "node:child_process"; spawn(process.execPath, ["-e", ${JSON.stringify(teimoso)}], { detached: true, stdio: ["ignore", "inherit", "inherit"] }); setInterval(() => {}, 1000);`);
  try {
    const [[neto]] = await Promise.all([once(rodada.stdout, "data"), once(outro.stdout, "data")]);
    assert.equal(await encerrarFilhos(rodada.pid, { espera: 300 }), 1);
    while (existe(Number(neto))) await new Promise(setImmediate);
    assert.ok(existe(rodada.pid)); assert.ok(existe(outro.pid));
  } finally { await sair(rodada); await sair(outro); }
});
