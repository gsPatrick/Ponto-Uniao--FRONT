// 28/12/2026: na publicação, a página inicial virava o atalho /app e mandava todo mundo para "baixar o aplicativo".
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import config from "../../next.config.mjs";

test("nenhuma página mora em app/app, que o build confunde com a inicial", () => assert.equal(existsSync("app/app"), false));

test("os atalhos /app e /app/empresa continuam levando para baixar", async () => {
  const para = Object.fromEntries((await config.redirects()).map((r) => [r.source, r.destination]));
  assert.deepEqual(para, { "/app": "/autonomo/baixar", "/app/empresa": "/empresa/baixar" });
});

test("a imagem do Docker não leva segredo nem teste", () => {
  const fora = readFileSync(".dockerignore", "utf8").split("\n");
  for (const f of [".env", ".env.*", ".git", "node_modules", "test"]) assert.ok(fora.includes(f), f);
});
