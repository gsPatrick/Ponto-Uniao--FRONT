/** Suspeita em documento de empresa: não publica nem aumenta lugares, com texto neutro igual ao da API. O resto continua. */
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { beforeEach, test } from "node:test";
import { fileURLToPath } from "node:url";

const RAIZ = new URL("../../", import.meta.url);
registerHooks({ resolve(nome, contexto, seguir) {
  if (contexto.parentURL?.includes("/node_modules/") || (!nome.startsWith("@/") && !nome.startsWith("."))) return seguir(nome, contexto);
  const base = nome.startsWith("@/") ? new URL(nome.slice(2), RAIZ) : new URL(nome, contexto.parentURL);
  const achado = ["", ".js", "/index.js"].map((fim) => new URL(base.href + fim)).find((u) => /\.\w+$/.test(u.pathname) && existsSync(fileURLToPath(u)));
  return achado ? { url: achado.href, format: "module", shortCircuit: true } : seguir(nome, contexto);
} });
const guardado = new Map();
globalThis.localStorage = { getItem: (k) => guardado.get(k) ?? null, setItem: (k, v) => guardado.set(k, String(v)), removeItem: (k) => guardado.delete(k) };
globalThis.window = Object.assign(new EventTarget(), { localStorage: globalThis.localStorage });
const loja = await import("@/services/missions");
const { companyStore } = await import("@/services/settings");
const { CHECKING_SAYS } = await import("@/lib/blocked");
const { closingOf } = await import("@/lib/closing");
const { addDays, today } = await import("@/lib/missions");

const nova = () => loja.publish({ roleId: "caixa", unit: "Centro", days: [addDays(today(), 3)], start: 8, hours: 4, seats: 2, notes: "" });
const recusa = { code: "conta-em-verificacao", status: 422, message: CHECKING_SAYS };
beforeEach(() => companyStore.save({ verificacao: false, conta: "ativa" }));

test("em verificação não publica nem aumenta lugares; diminuir e mudar o recado continuam", async () => {
  await nova(); const m = loja.getSnapshot().missions.at(-1), agora = () => loja.getSnapshot().missions.find((x) => x.id === m.id), antes = loja.getSnapshot().missions.length;
  companyStore.save({ verificacao: true });
  await assert.rejects(nova(), recusa); assert.equal(loja.getSnapshot().missions.length, antes);
  await assert.rejects(loja.editDetails(m.id, { seats: 3, notes: "" }), recusa); assert.equal(agora().seats, 2);
  await loja.editDetails(m.id, { seats: 1, notes: "Entrada pelos fundos." }); assert.deepEqual([agora().seats, agora().notes], [1, "Entrada pelos fundos."]);
  companyStore.save({ verificacao: false }); await nova();
});
test("o encerramento diz que espera a verificação; bloqueada, vale o texto do bloqueio", () => {
  const ids = (s) => { companyStore.save(s); return closingOf(loja.getSnapshot(), companyStore.get()).pendencias.map((p) => p.id); };
  assert.ok(ids({ verificacao: true }).includes("verificacao")); const b = ids({ conta: "bloqueada", contaOrigem: "equipe" }); assert.ok(b.includes("bloqueada")); assert.ok(!b.includes("verificacao"));
});
test("o texto é igual ao da API e não acusa", () => {
  const api = new URL("../Ponto-Uniao--API/src/features/alertas/alertas.service.js", RAIZ);
  assert.ok(readFileSync(api, "utf8").includes(`"${CHECKING_SAYS}"`)); assert.doesNotMatch(CHECKING_SAYS, /fraude|suspeita/i);
});
