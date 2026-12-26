import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

/** "Enviar outro" aparecia em um documento em análise, mas a API recusava: a tela só avisava da troca no aprovado. */
test("Enviar outro avisa a API da troca, em análise ou aprovado", () => {
  const folha = readFileSync(new URL("../../components/organisms/DocumentSheet/DocumentSheet.js", import.meta.url), "utf8");
  assert.match(folha, /sendDocument\(item\.id, f, .*\["ok", "analise"\]\.includes\(state\)\)/);
  const ligacao = readFileSync(new URL("../../services/live/acoes/pessoa.js", import.meta.url), "utf8");
  assert.match(ligacao, /\["POST", path, \{ trocar \}\]/); assert.match(ligacao, /\{ arquivo: id, trocar \}/);
});
/** "Registrar pedido" ficava desligado sem parecer: a pessoa tocava e nada acontecia. */
test("Registrar pedido sem escolher diz o que falta", () => {
  const folha = readFileSync(new URL("../../components/app/DataCenter/Sheets.js", import.meta.url), "utf8");
  assert.match(folha, /aria-disabled=\{!type\}>Registrar pedido/); assert.match(folha, /role="alert">Escolha o que você quer\./);
});
