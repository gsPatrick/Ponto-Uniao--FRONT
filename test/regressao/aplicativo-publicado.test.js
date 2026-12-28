/** 28/12/2026: erros vistos nos aplicativos baixados do site publicado. */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const ler = (f) => readFileSync(f, "utf8");
const vale = (env) => spawnSync(process.execPath, ["--input-type=module", "-e", `const s=(await import("node:fs")).readFileSync("lib/api.js","utf8"); process.stdout.write(String(eval(/LIVE = (.*);/.exec(s)[1])))`], { env: { PATH: process.env.PATH, ...env } }).stdout.toString();
test("site publicado sem a variável fala com a API: ninguém vê dados de exemplo", () => {
  assert.equal(vale({ NODE_ENV: "production" }), "true"); assert.equal(vale({ NODE_ENV: "production", NEXT_PUBLIC_API: "" }), "true");
  assert.equal(vale({ NODE_ENV: "development" }), "false"); assert.equal(vale({ NODE_ENV: "development", NEXT_PUBLIC_API: "sim" }), "true");
});
test("as telas de entrar e criar conta não falam em demonstração", () => assert.doesNotMatch(ler("components/organisms/AuthForms/AuthForms.js"), /Demonstração|DEMO/));
test("cada aplicativo tem o próprio nome, com o sufixo, no Android, no computador e no iPhone", async () => {
  const { APPS, appMetadata } = await import("@/lib/apps");
  for (const [id, fim] of [["autonomo", "Autônomo"], ["empresa", "Empresa"], ["admin", "Administração"]]) {
    const m = JSON.parse(ler(`public/${id}.webmanifest`)); assert.deepEqual([m.name, m.short_name], [`Ponto União - ${fim}`, `Ponto União - ${fim}`]);
    assert.notEqual(APPS[id].short, "Ponto União"); assert.equal(appMetadata(id).appleWebApp.title, APPS[id].short);
  }
  assert.match(ler("components/site/SiteChoose/SiteChoose.js"), /<a key=\{id\} href/); // carrega a página inteira: o iPhone lê o nome na chegada
});
test("os três aplicativos procuram versão nova, e o admin compara a dele", async () => {
  const { newer } = await import("@/lib/version");
  assert.match(ler("hooks/useUpdate.js"), /\(autonomo\|empresa\|admin\)/);
  assert.equal(newer('const VERSION = "aaaaaaaa";', "bbbbbbbb"), "aaaaaaaa");
  for (const [f, v] of [['const VERSION = "aaaaaaaa";', "aaaaaaaa"], ["<html>502</html>", "bbbbbbbb"], ["", "bbbbbbbb"], ['const VERSION = "aaaaaaaa";', ""]]) assert.equal(newer(f, v), "");
});
