/** 28/12/2026: o botão "Baixar o aplicativo" do site instalava o do autônomo sem perguntar. São dois: a pessoa escolhe antes. */
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";

const ler = (f) => readFileSync(f, "utf8");
test("os botões de baixar do site levam à escolha", () => {
  for (const f of ["SiteHero/SiteHero", "SiteHeader/SiteMenu", "SiteDevices/SiteDevices"]) {
    const s = ler(`components/site/${f}.js`);
    assert.match(s, /<Button[^>]*href="\/baixar"[^>]*><Icon name="download"/, f); assert.doesNotMatch(s, /useInstall/, f);
  }
  assert.match(ler("components/site/SiteInstall/SiteInstall.js"), /href="#aplicativo"><Icon name="download"/); // ali do lado, a escolha já existe
});
test("nada no site instala sem dizer qual aplicativo", () => {
  for (const f of readdirSync("components/site", { recursive: true }).filter((x) => /\w+\.js$/.test(x))) {
    const s = ler(`components/site/${f}`);
    if (/useInstall\(\)/.test(s)) assert.match(s, /const \{ device \} = useInstall\(\)/, f); // só para saber o aparelho
  }
});
test("a escolha mostra os dois, sem nenhum marcado, e não oferece nenhum ao navegador antes", () => {
  const s = ler("components/site/SiteChoose/SiteChoose.js");
  assert.match(s, /\["autonomo", "empresa"\]\.map/); assert.match(s, /href=\{APPS\[id\]\.path\}/); assert.doesNotMatch(s, /useState|"admin"/);
  assert.match(ler("app/baixar/page.js"), /manifest: null/);
});
/** 28/12/2026: a logo entortava ao passar o mouse. */
test("a logo dos dois cartões fica parada e reta com o mouse em cima", () => {
  const css = ler("components/site/SiteChoose/SiteChoose.module.css");
  assert.doesNotMatch(css, /rotate|hover img/);
});
