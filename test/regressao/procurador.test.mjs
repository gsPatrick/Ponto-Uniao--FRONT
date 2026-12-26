/** Procurador sem procuração aprovada não publica nem aumenta lugares na demonstração, com os textos da API. O resto continua. */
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
const { PROXY_SAYS, publishStop } = await import("@/lib/blocked");
const { explain } = await import("@/lib/problems");
const { addDays, today } = await import("@/lib/missions");

const nova = () => loja.publish({ roleId: "caixa", unit: "Centro", days: [addDays(today(), 3)], start: 8, hours: 4, seats: 2, notes: "" });
const por = (procuracao) => companyStore.save({ semProcuracao: { estado: procuracao }, documentos: { ...companyStore.get().documentos, procuracao } });
beforeEach(() => companyStore.save({ semProcuracao: null, verificacao: false, conta: "ativa" }));

test("faltando ou em análise não publica nem aumenta lugares; aprovada, sim; menos lugares e o recado continuam", async () => {
  await nova(); const { id } = loja.getSnapshot().missions.at(-1), antes = loja.getSnapshot().missions.length;
  for (const estado of ["falta", "analise"]) {
    por(estado); const recusa = { code: "sem-procuracao", status: 422, message: PROXY_SAYS[estado], estado };
    await assert.rejects(nova(), recusa); await assert.rejects(loja.editDetails(id, { seats: 3, notes: "" }), recusa); assert.equal(loja.getSnapshot().missions.length, antes);
  }
  await loja.editDetails(id, { seats: 1, notes: "Portão 2." }); por("ok"); await nova(); assert.equal(loja.getSnapshot().missions.length, antes + 1);
});
test("a empresa só tem procurador: convidado também espera, e o texto diz que é a empresa que precisa enviar", async () => {
  const antes = companyStore.get(); companyStore.save({ gestores: [...antes.gestores, { id: "g8", nome: "Rui", email: "rui@exemplo.com", papel: "dono", unidade: "" }, { id: "g9", nome: "Ana", email: "ana@exemplo.com", papel: "gerente", unidade: "" }] });
  for (const [quem, texto] of [["g1", "falta"], ["g8", "convidado"], ["g9", "pedir"]]) { por("falta"); companyStore.save({ quem }); await assert.rejects(nova(), { code: "sem-procuracao", estado: "falta", message: PROXY_SAYS[texto] }); }
  por("ok"); await nova(); companyStore.save({ gestores: antes.gestores, quem: antes.quem });
});
test("os textos são os da API, não acusam, e a saída é Documentos", () => {
  const api = readFileSync(new URL("../Ponto-Uniao--API/src/features/documentos/procuracao.service.js", RAIZ), "utf8").replaceAll("${PEDE}", "Para publicar ou aumentar lugares, ");
  for (const texto of Object.values(PROXY_SAYS)) { assert.ok(api.includes(texto), texto); assert.doesNotMatch(texto, /fraude|suspeita/i); }
  assert.equal(explain({ code: "sem-procuracao", status: 422, message: "x" }).next.name, "Abrir Documentos");
});
test("com a API, a tela para com o estado e o texto que vieram, também quando a saída é o suporte", () => {
  const texto = "Texto pronto da API.", para = (estado) => publishStop({ ...companyStore.get(), semProcuracao: { estado, texto } });
  for (const estado of ["falta", "analise", "suporte"]) assert.deepEqual([para(estado)?.id, para(estado)?.text], ["procuracao", texto], estado);
  assert.equal(para("falta").go[1], "Abrir Documentos"); assert.equal(para("suporte").go[1], "Falar com o suporte");
});
