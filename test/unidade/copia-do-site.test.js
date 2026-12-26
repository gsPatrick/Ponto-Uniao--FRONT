/** 25/12/2026: a API perdeu código no ponto de volta, por uma regra do .gitignore, e a rodada não viu. No site, a cópia também leva só o que o Git guardaria. */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { copiarSite } from "../apoio/site-parado.mjs";

for (const comGit of [true, false]) test(`a cópia do site ${comGit ? "leva só o que o Git guardaria" : "funciona sem Git"}, sem segredo`, (t) => {
  const casa = mkdtempSync(join(tmpdir(), "ponto-site-")); t.after(() => rmSync(casa, { recursive: true }));
  const site = join(casa, "site"), por = (f, texto = "") => { mkdirSync(join(site, f, ".."), { recursive: true }); writeFileSync(join(site, f), texto); };
  for (const f of ["app/page.js", "app/apagado.js", "lib/out/b.js", ".env.local", "node_modules/x/i.js", "test/a.test.js"]) por(f);
  por(".gitignore", "node_modules\nout\n.env*\n");
  if (comGit) for (const args of [["init", "-q"], ["add", "."]]) execFileSync("git", args, { cwd: site });
  por("app/nova.js"); rmSync(join(site, "app/apagado.js"));
  const copia = join(casa, "copia"); copiarSite(site, copia);
  const tem = (f) => existsSync(join(copia, f));
  assert.deepEqual(["app/page.js", "app/nova.js", "node_modules/x/i.js"].filter((f) => !tem(f)), []);
  assert.deepEqual(["app/apagado.js", ".env.local", ".git", "test"].filter(tem), []);
  assert.equal(tem("lib/out/b.js"), !comGit);
});
