/** O catálogo da tela é o mesmo da API: nome, filtros e quem pode abrir. */
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { REPORTS } from "@/lib/reports";

const DIR = new URL("../../../Ponto-Uniao--API/src/features/relatorios/", import.meta.url), FILE = { autonomo: "do-autonomo.js", empresa: "da-empresa.js", admin: "da-equipe.js" };
test("todo relatório da tela existe na API, com o mesmo nome e os mesmos filtros", { skip: !existsSync(DIR) }, () => {
  for (const [area, file] of Object.entries(FILE)) {
    const src = readFileSync(new URL(file, DIR), "utf8"), api = [...src.matchAll(/^  ([a-z]+): \{\n    nome: "([^"]+)",(?: precisa: "([a-z]+)",)? filtros: (\[[^\]]*\])(.*)$/gm)].map(([, id, name, need, f, rest]) => [id, name, need, JSON.parse(f).sort().join(), /semPeriodo: true/.test(rest)]);
    const ours = REPORTS[area].flatMap((t) => t.items).map((r) => [r.id, r.name, r.need, [...r.filters].sort().join(), !!r.still]), sort = (l) => l.sort(([a], [b]) => a.localeCompare(b));
    assert.ok(api.length > 5, file); assert.deepEqual(sort(ours), sort(api), area);
  }
});
