/** Resposta da API pela metade derrubava Início, Missões e Sistema, e Funções mostrava "R$ NaN por hora". */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { ligarAparelho } from "../apoio/aparelho.js";

ligarAparelho();
const { peoplePerHour, whenOf, missionDay, casePlace } = await import("@/lib/admin/missions"), { today } = await import("@/lib/missions");
const { sentence } = await import("@/lib/admin/registry"), { doc } = await import("@/lib/config/arrumar"), { readRules } = await import("@/services/live/regras"), { TERMOS } = await import("@/lib/admin/content").then(async () => ({ TERMOS: (await import("@/lib/admin/content")).CONTENT["legal.termos"].first({}) }));
const responde = (regras) => { globalThis.fetch = async (url) => new Response(JSON.stringify(String(url).includes("historico") ? { itens: [], proximo: null } : regras), { status: 200, headers: { "content-type": "application/json" } }); };
const BOA = { versao: 3, em: "2026-12-27T10:00:00Z", motivo: "", regras: [{ regra: "TAXA_MISSAO_PCT", valor: 1000 }], funcoes: [{ id: "caixa", nome: "Operador de Caixa", centavos: 2000 }], receber: true };

test("missão sem duração não vira coluna, e o gráfico não quebra", () => { for (const hours of [0, -1]) assert.deepEqual(peoplePerHour([{ state: "aberta", date: today(), start: 8, hours, reservadas: 2 }]), []); assert.match(readFileSync("components/admin/AdminMissions/Day.js", "utf8"), /!\(top > 0\)/); });
test("sem o dia, a tela diz isso, e não Invalid Date", () => { assert.equal(whenOf({}), "Sem data"); assert.equal(missionDay({ date: null }), "Sem data"); assert.equal(casePlace({ place: "", unit: "" }), "Sem loja"); assert.equal(casePlace({ place: "Mercado", unit: "Centro" }), "Mercado, Centro"); });
test("ação sem quem fez não derruba o Início", () => assert.match(sentence({ acao: "", quem: { id: "", email: "" } }, { id: "eu", nome: "Ana" }), /^Equipe /));
test("regra ou função pela metade é recusada, e não completada com valor de exemplo", async () => {
  responde(BOA); assert.equal((await readRules("admin")).version, 3);
  for (const ruim of [{ regras: null }, { regras: [] }, { regras: [{}] }, { regras: [{ regra: "TAXA_MISSAO_PCT", valor: null }] }, { funcoes: null }, { funcoes: [{ id: "caixa", nome: "Caixa" }] }, { funcoes: [{ id: "caixa", centavos: 2000 }] }]) { responde({ ...BOA, ...ruim }); await assert.rejects(readRules("admin"), { code: "resposta-invalida" }, JSON.stringify(ruim)); }
});
test("texto legal com frase que não veio volta ao inicial inteiro", () => { assert.equal(doc(TERMOS), true); assert.equal(doc({ ...TERMOS, summary: [null] }), false); assert.equal(doc({ ...TERMOS, sections: TERMOS.sections.map((s) => ({ ...s, body: [["a", null]] })) }), false); });
test("o Início limpa o período e os dias antes de usar", () => { const s = readFileSync("services/live/acoes/admin-dia.js", "utf8"); assert.match(s, /isDay\(p\?\.de\) && isDay\(p\.ate\)/); assert.match(s, /filter\(\(d\) => isDay\(d\.dia\)\)/); });
test("dia e prazo que não existem não viram Invalid Date nem NaN", async () => {
  const { dayIn, listOf, whole } = await import("@/services/live/painel"), { until } = await import("@/lib/admin/queues");
  assert.equal(dayIn("2026-12-27"), "2026-12-27"); for (const v of [null, undefined, "", "novidade", 0]) assert.equal(dayIn(v), "");
  assert.equal(until("novidade"), "até o fim do prazo"); assert.equal(until(undefined), "até o fim do prazo"); assert.ok(listOf);
  assert.throws(() => whole("filas")({}), { code: "resposta-invalida" }); assert.deepEqual(whole("filas")({ filas: {} }), { filas: {} });
});
test("lista que não veio é falha, e não lista vazia", () => assert.match(readFileSync("services/live/painel.js", "utf8"), /itens: rowsOf\(r\)/));
test("linha da agenda sem nomes ainda tem quem mostrar", () => assert.match(readFileSync("services/live/acoes/admin-dia.js", "utf8"), /nomes\.length \? nomes : \["Sem nome"\]/));
