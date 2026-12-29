/** 29/12/2026, pedidos do cliente: a equipe vê onde a pessoa está durante a missão, e os termos são aceitos na porta, sem baixar. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { beforeEach, test } from "node:test";
import { ligarAparelho } from "../apoio/aparelho.js";

const ler = (f) => readFileSync(f, "utf8");
ligarAparelho();
const { whereText } = await import("@/lib/admin/where");
const { whereNow, whereState, within } = await import("@/lib/where");
const { acceptedHere, acceptHere, forgetJust, justAccepted } = await import("@/lib/legal/door");
const { LEGAL_VERSION } = await import("@/lib/legal/meta");
const aparelho = (getCurrentPosition) => Object.defineProperty(globalThis, "navigator", { configurable: true, value: { geolocation: getCurrentPosition && { getCurrentPosition } } });
beforeEach(() => { localStorage.clear(); sessionStorage.clear(); });

test("quem chegou antes da hora já aparece como agora; quem saiu, pelo momento", () => {
  const agora = Date.parse("2026-12-29T12:00:00Z"), p = (status, momento, em, km = 0.1) => ({ status, posicoes: [{ momento, em, km, latitude: -23.5, longitude: -46.6 }] });
  assert.equal(whereText(p("trabalhando", "durante", "2026-12-29T11:48:00Z"), agora).text, "A 0,1 km da loja, há 12 min"); assert.equal(whereText(p("trabalhando", "entrada", "2026-12-29T10:00:00Z"), agora).text, "A 0,1 km da loja, há 2 horas");
  assert.equal(whereText(p("trabalhando", "entrada", "2026-12-29T12:00:09Z", null), agora).text, "Local registrado, agora"); assert.equal(whereText(p("finalizada", "saida", "2026-12-29T10:00:00Z"), agora).text, "A 0,1 km da loja, no check-out");
  assert.equal(whereText({ status: "trabalhando", posicoes: [] }), null); assert.equal(whereText({ status: "trabalhando" }), null);
});
test("sem permissão, sem resposta ou sem o recurso, a leitura devolve null e nunca trava o check-in", async () => {
  aparelho(null); assert.equal(await whereNow(), null);
  aparelho((ok, no) => no({ code: 1 })); assert.equal(await whereNow(), null); assert.equal(whereState(), "denied");
  aparelho((ok) => ok({ coords: { latitude: -23.5, longitude: -46.6, accuracy: 17.6 } })); assert.deepEqual(await whereNow(), { latitude: -23.5, longitude: -46.6, precisao: 18 }); assert.equal(whereState(), "on");
  aparelho(() => {}); assert.equal(await within(whereNow(), 20), null);
});
test("o aceite da porta vale para a versão lida e entra em uma conta só", () => {
  assert.equal(acceptedHere(), false); acceptHere(); assert.equal(acceptedHere(), true); assert.equal(justAccepted(), LEGAL_VERSION); forgetJust(); assert.equal(justAccepted(), ""); assert.equal(acceptedHere(), true);
});
test("os termos não baixam em lugar nenhum, e a porta vem antes de entrar", () => {
  assert.doesNotMatch(ler("components/site/SiteLegal/SiteLegal.js"), /window\.print|PDF/); assert.match(ler("components/app/DataCenter/DataCenter.js"), /!isTerms\(d\.id\)/); assert.match(ler("components/app/DataCenter/Sheets.js"), /keep=\{!String\(item\.id\)\.startsWith\("aceite-"\)\}/);
  assert.match(ler("components/templates/AuthGate/AuthGate.js"), /app !== "admin" && !out .*<Door/); assert.doesNotMatch(ler("components/app/Terms/Door.js"), /download|\.pdf/);
});
