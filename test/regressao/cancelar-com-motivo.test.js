/** 26/12/2026: o motivo do cancelamento é só da equipe. Nenhuma tela ou aviso de quem trabalha pode ler. */
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { test } from "node:test";

const RAIZ = new URL("../../", import.meta.url);
test("o motivo do cancelamento só é escrito, e nenhuma tela de quem trabalha o lê", () => {
  const usa = ["components", "lib", "services", "hooks", "app"].flatMap((d) => readdirSync(new URL(d, RAIZ), { recursive: true }).filter((f) => /\.js$/.test(f) && statSync(new URL(`${d}/${f}`, RAIZ)).isFile()).map((f) => `${d}/${f}`)).filter((f) => readFileSync(new URL(f, RAIZ), "utf8").includes("cancelReason"));
  assert.deepEqual(usa, ["services/missions.js"]);
});
