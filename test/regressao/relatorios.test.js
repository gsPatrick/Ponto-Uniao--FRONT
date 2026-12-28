/** 28/12/2026: a página Relatórios. Todo relatório abre em todo volume de dados, os filtros somam certo, e quem trabalha nunca vê a taxa da empresa. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { ligarAparelho } from "../apoio/aparelho.js";

ligarAparelho();
const { REPORTS, reportsOf, queryOf, datesProblem } = await import("@/lib/reports"), { reportDemo, spanOf } = await import("@/services/reports-demo");
const { adminStore } = await import("@/services/settings"), { resetAdmin } = await import("@/services/admin/store");
const F = { periodo: "tudo", de: "", ate: "", unidade: "", funcao: "", situacao: "", busca: "" }, itemsOf = (a) => REPORTS[a].flatMap((t) => t.items);

test("todo relatório abre, com texto em tudo, e a página 2 continua a 1", () => {
  for (const v of ["novo", "poucos", "comum", "muitos"]) {
    adminStore.save({ volume: v }); resetAdmin();
    for (const area of Object.keys(REPORTS)) for (const r of itemsOf(area)) {
      const all = reportDemo(area, r.id, F, { limite: 0 }), t = JSON.stringify(all.itens) + JSON.stringify(all.somas);
      assert.doesNotMatch(t, /undefined|NaN|Invalid|\[object/, `${v} ${area} ${r.id}`); assert.equal(all.itens.length, all.total); assert.equal(new Set(all.itens.map((i) => i.id)).size, all.total, `${area} ${r.id}: id repetido`);
      const [a, b] = [0, 20].map((cursor) => reportDemo(area, r.id, F, { cursor }).itens); assert.deepEqual([...a, ...b], all.itens.slice(0, 40));
      for (const s of all.situacoes) assert.ok(reportDemo(area, r.id, { ...F, situacao: s.id }).total <= all.total);
      assert.equal(reportDemo(area, r.id, { ...F, busca: "nadaigual" }).total, r.filters.includes("busca") ? 0 : all.total);
    }
  }
});
test("quem trabalha não vê a taxa da empresa, e a loja não vê quem desistiu", () => {
  for (const r of itemsOf("autonomo")) assert.doesNotMatch(JSON.stringify(reportDemo("autonomo", r.id, F, { limite: 0 })), /Taxa do Ponto|taxa da empresa/i);
  assert.doesNotMatch(JSON.stringify(reportDemo("empresa", "presenca", F).situacoes), /Cancel|Perdeu/);
});
test("sem o papel do dinheiro, só aparecem os relatórios da equipe; fatura só existe com fatura", () => {
  assert.deepEqual(reportsOf("empresa", { can: () => false }).map((t) => t.topic), ["Equipe"]);
  assert.ok(!reportsOf("empresa", { bills: false }).some((t) => t.items.some((r) => r.id === "faturas"))); assert.ok(reportsOf("empresa").some((t) => t.items.some((r) => r.id === "faturas")));
});
test("os períodos e o pedido para a API", () => {
  const s = (p, h) => Object.values(spanOf({ periodo: p }, h)).join(" ");
  assert.equal(s("mes", "2028-02-10"), "2028-02-01 2028-02-29"); assert.equal(s("passado", "2027-01-05"), "2026-12-01 2026-12-31"); assert.equal(s("tres", "2027-01-05"), "2026-11-01 2027-01-31"); assert.equal(s("semana", "2027-01-03"), "2026-12-28 2027-01-03");
  const r = itemsOf("empresa").find((x) => x.id === "estornos");
  assert.equal(queryOf(r, { ...F, periodo: "mes", funcao: "caixa", unidade: "u1" }), "periodo=mes&unidade=u1"); assert.equal(queryOf(itemsOf("admin").find((x) => x.still), F), "");
  assert.match(datesProblem({ periodo: "datas", de: "2026-02-01", ate: "2026-01-01" }), /antes/); assert.equal(datesProblem({ periodo: "mes" }), "");
});
// 28/12/2026: o resumo usava uma cor que não existe, e os números ficavam azuis no fundo azul.
test("toda cor da página existe no projeto", async () => {
  const { globSync, readFileSync } = await import("node:fs"), css = globSync("{app,components}/**/*.css").map((f) => readFileSync(f, "utf8")).join("\n"), page = readFileSync("components/app/Reports/Reports.module.css", "utf8");
  for (const [, v] of page.matchAll(/var\((--[a-z0-9-]+)/g)) if (!["--i", "--n"].includes(v)) assert.ok(css.includes(`${v}:`), v);
});
