/** 27/12/2026. A tela de espaço das Configurações do admin: porcentagem, prazo e as somas. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { ligarAparelho } from "../apoio/aparelho.js";

ligarAparelho();
const { howLong, percent } = await import("@/components/admin/AdminSettings/spaceMath"), { space } = await import("@/lib/file"), { storageNow } = await import("@/services/admin/armazenamento");
const GB = 1e9, meses = (...l) => l.map((bytes, i) => ({ mes: `2026-0${i + 1}`, bytes }));

test("quanto dura conta só os meses inteiros, e cala quando não sabe", () => {
  assert.match(howLong({ bytes: 4 * GB, meses: meses(0, 0, GB, GB, GB, 0.01 * GB) }, 10 * GB), /mais 6 meses\./); assert.match(howLong({ bytes: 9 * GB, meses: meses(GB, 0) }, 10 * GB), /mais 1 mês\./);
  assert.match(howLong({ bytes: 9.9 * GB, meses: meses(GB, 0) }, 10 * GB), /menos de um mês/); assert.match(howLong({ bytes: 1e6, meses: meses(1e6, 0) }, 10 * GB), /mais de 2 anos/);
  for (const [bytes, l] of [[0, []], [GB, meses(0, GB)], [11 * GB, meses(GB, GB)]]) assert.equal(howLong({ bytes, meses: l }, 10 * GB), "");
});
test("porcentagem e tamanho nunca mostram zero quebrado", () => { assert.deepEqual([percent(0, 0), percent(1, 1e6), percent(5, 10), percent(12, 10)], ["0%", "menos de 1%", "50%", "120%"]); assert.deepEqual([space(0), space(1.31e9), space(12.6e9)], ["0 KB", "1,3 GB", "12,6 GB"]); });
test("na demonstração, as partes somam o total", () => { const s = storageNow(), soma = s.tipos.reduce((n, t) => n + t.bytes, 0); assert(Math.abs(soma - s.bytes) < 10); assert.equal(s.meses.length, 6); });
