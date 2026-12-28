import assert from "node:assert/strict";
import { globSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import config from "../../next.config.mjs";
import { FORA, TELAS } from "../apoio/telas-do-site.js";

test("toda página do site está na lista das telas testadas, ou diz por que ficou de fora", async () => {
  const app = fileURLToPath(new URL("../../app/", import.meta.url));
  const paginas = globSync("**/page.js", { cwd: app }).map((f) => `/${f.replace(/\/?page\.js$/, "").replace(/\([^)]+\)\/?/g, "").replace(/\/$/, "")}`);
  paginas.push(...(await config.redirects()).map((r) => r.source)); // atalhos
  const conhecidas = [...Object.values(TELAS).flat(), ...Object.keys(FORA)];
  assert.deepEqual(paginas.filter((p) => !conhecidas.includes(p)).sort(), [], "página nova sem teste: ponha em test/apoio/telas-do-site.js");
  assert.deepEqual(conhecidas.filter((p) => !paginas.includes(p)).sort(), [], "a lista cita página que não existe mais");
});
