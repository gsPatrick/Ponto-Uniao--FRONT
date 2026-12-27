/** O dado que falta não deixa frase pela metade: "Boa noite,", "Autônomo," e "Unidade Unidade 3" apareceram com a API ligada. */
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { ligarAparelho } from "../apoio/aparelho.js";

ligarAparelho();
const { inLine, unitText } = await import("@/lib/admin/queues");
test("sem o segundo dado, não sobra vírgula", () => { for (const vazio of ["", "  ", undefined, null]) assert.equal(inLine("Boa noite", vazio), "Boa noite"); assert.equal(inLine("Autônomo", "São Paulo, SP"), "Autônomo, São Paulo, SP"); });
test("a loja que já escreveu Unidade no nome não lê a palavra duas vezes", () => { assert.equal(unitText("Centro"), "Unidade Centro"); for (const n of ["Unidade 3", "unidade Vila", "Filial Norte", "Loja 2"]) assert.equal(unitText(n), n); assert.equal(unitText("Lojão do Zé"), "Unidade Lojão do Zé"); });
test("as telas usam as duas funções", () => {
  const ler = (d) => readdirSync(d, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? ler(`${d}/${f.name}`) : f.name.endsWith(".js") ? [readFileSync(`${d}/${f.name}`, "utf8")] : []));
  const tudo = ler("components/admin").join("\n"); assert.doesNotMatch(tudo, /`Unidade \$\{/); assert.doesNotMatch(tudo, /"Autônomo"\}, \$\{/); assert.match(readFileSync("components/admin/AdminHome/AdminHome.js", "utf8"), /inLine\(hello\(\)/);
});
test("com a API ligada, Configurações não fala em demonstração nem acha Simular na busca", () => { for (const f of ["components/app/Settings/topics.js", "components/admin/AdminSettings/topics.js"]) { const s = readFileSync(f, "utf8"); for (const l of s.split("\n").filter((x) => /text: .*limpeza e demonstração|"Simular (conta nova|primeiro dia)"/i.test(x))) { assert.match(l, /text: LIVE \? "[^"]*[Ll]impeza" :/, f); assert.match(l, /words: LIVE \? \[\] : \[/, f); } } });
test("motivo que a pessoa já terminou com ponto não ganha outro", async () => { const { dot } = await import("@/lib/admin/queues"); assert.equal(dot("Não é daqui."), "Não é daqui."); assert.equal(dot("As datas não batem"), "As datas não batem."); assert.equal(dot(""), ""); });
