/** Com a API, os termos, as dúvidas e a versão que a pessoa aceita são os dela, e não a cópia do aplicativo. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { ligarAparelho } from "../apoio/aparelho.js";

process.env.NEXT_PUBLIC_API = "sim"; ligarAparelho();
const real = () => JSON.parse(readFileSync(new URL("../apoio/respostas/config.json", import.meta.url), "utf8"));
const { ConfigStart, configNow } = await import("../../services/config.js"), { default: arrumar } = await import("../../lib/config/arrumar.js"), meta = await import("../../lib/legal/meta.js"), { default: termos } = await import("../../lib/legal/termos.js"), { default: conta } = await import("../../lib/legal/contaPropria.js"), { default: duvidas } = await import("../../components/site/SiteFaq/questions.js");
const publicada = () => { const v = real(); v.legal.versao = "0.3.4-31"; v.legal.data = "1 de janeiro de 2027"; v.legal.mudancas.autonomo = [["Mudou", "Isto."]]; v.legal.textos.termos.title = "Termos novos"; v.legal.textos["conta-propria"].lead = "Outra abertura."; v.duvidas.trabalhar = [{ q: "Pergunta nova?", a: "Resposta nova." }]; return v; };

test("versão, data, resumo, termos e dúvidas trocados no painel chegam à tela já na primeira pintura", () => {
  const v = publicada(); ConfigStart({ value: { ...arrumar(v), regras: v.regras, funcoes: v.funcoes } });
  assert.deepEqual([meta.LEGAL_VERSION, meta.LEGAL_DATE, meta.LEGAL_CHANGES.autonomo], ["0.3.4-31", "1 de janeiro de 2027", [["Mudou", "Isto."]]]);
  assert.deepEqual([termos.title, conta.lead, duvidas.trabalhar[0].q], ["Termos novos", "Outra abertura.", "Pergunta nova?"]); assert(duvidas.empresa.length > 1);
});
test("o que ficou guardado no aparelho passa de novo pela arrumação e continua igual", () => { const um = arrumar(publicada()); assert.deepEqual(arrumar(JSON.parse(JSON.stringify(um))), um); });
test("texto quebrado, nulo ou faltando volta ao do aplicativo, e versão pela metade não vale", () => {
  for (const legal of [null, {}, { versao: null }, { versao: "0.3", data: null }, { versao: "<b>", data: "x", mudancas: {} }, { textos: { termos: { title: "Só o título" } } }]) { const c = arrumar({ legal, duvidas: null }); assert.deepEqual([c.legal, c.textos], [{ minuta: true }, {}]); }
  assert(configNow().versao);
});
