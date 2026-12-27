/** Regressão: com a API ligada, os botões da Efí em Sistema respondiam "Esta parte ainda não está pronta", e o painel não tinha como guardar os dados, testar nem registrar as respostas. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const ler = (f) => readFileSync(f, "utf8"), servico = ler("services/admin/gateway.js"), acoes = ler("services/live/acoes/admin-pessoas.js"), tela = ler("components/admin/AdminSystem/topics/Auto.js");
test("toda ação da Efí tem o seu pedido, e a tela lê da API", () => {
  const nomes = [...servico.matchAll(/link\("(\w+)"/g)].map((m) => m[1]); assert.equal(nomes.length, 8);
  for (const n of nomes) assert.match(acoes, new RegExp(`^  ${n}: \\{ (send|run):`, "m"), n);
  assert.match(servico, /linkRead\("gatewayNow"/); assert.match(acoes, /reads = \{[^}]*gatewayNow/);
});
test("o arquivo vai junto, e a resposta do advogado leva o que foi dito", () => {
  assert.match(tela, /saveCertificate, \{ nome, arquivo, senha, senhaCertificado: doArquivo \}/); assert.match(tela, /ok: r === "sim", nota, senha/);
  assert.match(tela, /g\.aoTestar && !tested/, "o texto do código de R$ 0,01 aparece antes do botão");
});
