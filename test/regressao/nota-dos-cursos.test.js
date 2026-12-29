/** Regressão: a página Cursos dizia "Só algumas funções exigem curso" mesmo quando a regra pedia curso em todas. O texto segue a regra. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

test("a nota dos cursos acompanha quantas funções exigem curso", async () => {
  const { roleNote } = await import("@/lib/training"), r = (...l) => l.map((training) => ({ training }));
  assert.match(roleNote(r(true, true)), /^Todas/); assert.match(roleNote(r(true, false)), /^Só algumas/); assert.match(roleNote(r(false, false)), /^Nenhuma/);
});
test("Ver turmas troca para Presenciais mesmo com a página Cursos já aberta: a escolha vem do endereço, e não de um valor guardado ao abrir", () => {
  const f = readFileSync(new URL("../../components/worker/WorkerProfile/Courses.js", import.meta.url), "utf8");
  assert.match(f, /picked = useSearchParams\(\)/); assert.doesNotMatch(f, /useState\(useSearchParams/);
});
