/** Achado na empresa em 26/12/2026: ao deixar a empresa, a janela "Entre de novo" cobria "Você saiu da empresa". Vale também para excluir a conta e encerrar a empresa. */
import { after, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { ligarAparelho } from "../apoio/aparelho.js";

process.env.NEXT_PUBLIC_API = "sim";
ligarAparelho();
const avisos = [];
globalThis.document = Object.assign(new EventTarget(), { hidden: false, documentElement: { dataset: {} } });
Object.assign(window.location, { pathname: "/empresa/configuracoes", replace: () => { avisos.push("foi"); } });
window.addEventListener("sessao", () => { avisos.push("sessao"); });
const { ACTIONS } = await import("../../services/live/acoes/index.js"), base = await import("../../services/live/base.js"), { link } = await import("../../services/live/ligar.js");
const { openSession } = await import("../../lib/apps.js");
after(base.forgetAll);

let dentro, resposta;
const json = (corpo, status = 200) => new Response(status === 204 ? null : JSON.stringify(corpo), { status });
const semSessao = () => json({ error: "nao-entrou", message: "Entre para continuar." }, 401);
globalThis.fetch = async (url, { method = "GET" } = {}) => {
  if (method === "GET") return dentro ? json({ conta: "c1" }) : semSessao();
  const r = resposta(); await base.refresh("empresa"); // o canal ao vivo avisa antes de a resposta chegar
  return r;
};
beforeEach(() => { base.forgetAll(); avisos.length = 0; dentro = true; openSession?.("empresa"); });
ACTIONS.testeSair = { refresh: false, parts: (r) => r?.fim === true, send: () => ["POST", "/sair"] };
const sair = link("testeSair", () => {});

test("as três saídas de vez dizem quando a sessão acaba de propósito", () => {
  assert.equal(ACTIONS.leaveCompany.parts(), true);
  assert.deepEqual([ACTIONS.deleteAccount.parts({ situacao: "inativada" }), ACTIONS.deleteAccount.parts(null)], [true, false]);
  assert.deepEqual(["encerrada", "pedido"].map((situacao) => ACTIONS.requestClose.parts({ situacao })), [true, false]);
});
test("quem saiu de propósito não vê o aviso de sessão terminada, nem na leitura seguinte", async () => {
  resposta = () => { dentro = false; return json({ fim: true }); };
  await sair(); await base.refresh("empresa");
  assert.deepEqual(avisos, []);
});
test("a saída recusada, ou que ainda não acabou, não cala o aviso", async () => {
  resposta = () => json({ error: "senha-incorreta", message: "Senha incorreta." }, 422);
  await assert.rejects(sair());
  resposta = () => json({ fim: false }); await sair();
  dentro = false; await base.refresh("empresa");
  assert.equal(avisos.length, 1);
});
