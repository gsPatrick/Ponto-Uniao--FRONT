// 27/12/2026: abrir o sino marcava tudo como visto, sem a pessoa escolher. Agora só sai o que ela abre ou marca, e nada se perde.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { addSeen, splitSeen } from "../../lib/seen.js";

test("marcar um aviso não mexe nos outros nem esquece os de antes", () => {
  const list = [{ id: "a" }, { id: "b" }, { id: "c" }], seen = addSeen(["antigo"], ["b"]);
  assert.deepEqual(seen, ["b", "antigo"]);
  assert.deepEqual(splitSeen(list, seen).map((l) => l.map((n) => n.id)), [["a", "c"], ["b"]]);
});
test("marcar de novo não repete, e o que sai do limite é o mais antigo", () => {
  assert.deepEqual(addSeen(["a", "b"], ["b"]), ["b", "a"]);
  const cheio = addSeen(Array.from({ length: 1000 }, (_, i) => `v${i}`), ["novo"]);
  assert.equal(cheio.length, 1000); assert.equal(cheio[0], "novo"); assert.ok(!cheio.includes("v999"));
});
test("as três áreas usam a mesma folha, e abrir o sino não guarda nada", () => {
  for (const p of ["admin/AdminHome/AdminHome", "worker/WorkerHome/WorkerHome", "company/CompanyHome/CompanyHome"]) {
    const s = readFileSync(new URL(`../../components/${p}.js`, import.meta.url), "utf8");
    assert.match(s, /<Notices area=/, p); assert.equal(s.match(/save\("lidos"/g)?.length, 1, p);
  }
});
