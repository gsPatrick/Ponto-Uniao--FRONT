/** 27/12/2026. Tamanho, quantidade e guarda dos arquivos estavam fixos no código. Agora seguem o painel, também com a tela aberta. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { ligarAparelho } from "../apoio/aparelho.js";

ligarAparelho();
const { fileError, upTo } = await import("@/lib/file"), { attachMax, pdfTooBig } = await import("@/lib/attach");
const { publishRules, resetRules } = await import("@/services/rules"), { RULE_TOPICS } = await import("@/lib/admin/ruleTopics");
const { storageNow, testStorage } = await import("@/services/admin/armazenamento"), { excluidasNow, seeAccess } = await import("@/services/admin/acessos");
const MB = 1024 * 1024, pdf = (size) => ({ type: "application/pdf", size }), MOTIVO = "Ofício 123 da Justiça";

test("o tamanho que a tela aceita e a frase dela mudam com a regra", async () => {
  resetRules(); assert.equal(upTo(), "até 10 MB"); assert.equal(fileError(pdf(10 * MB)), ""); assert.match(fileError(pdf(10 * MB + 1)), /passa de 10 MB/);
  await publishRules({ base: 1, values: { FILE_MB: 20, ATTACH_MB: 2 }, reason: "Teste" });
  assert.equal(upTo(), "até 20 MB"); assert.equal(fileError(pdf(15 * MB)), ""); assert.equal(attachMax(), 2 * MB); assert.match(pdfTooBig(3 * MB), /Cabem até 2 MB/); resetRules();
});
test("nenhuma tela escreve o limite à mão", () => {
  for (const f of ["components/app/Support/AttachField.js", "components/worker/WorkerProfile/WorkCard.js", "components/organisms/DocumentSheet/DocumentSheet.js", "lib/file.js", "lib/attach.js"]) assert.doesNotMatch(readFileSync(new URL(`../../${f}`, import.meta.url), "utf8").replace(/\/\*[^]*?\*\//g, ""), /\d+ MB/, f);
});
test("guardar: desligado apaga na hora; ligado diz por quanto tempo", () => {
  const [p] = RULE_TOPICS.arquivos[0].rules; assert.equal(p.id, "PAPERS_KEEP"); assert.equal(p.example(0), "Apagados na hora."); assert.match(p.example(1), /1.mês/); assert.match(p.example(6), /6.meses/);
});
test("a ficha de quem saiu mostra o documento só quando a regra guarda, e o teste do armazenamento responde", async () => {
  resetRules(); const x = excluidasNow()[0]; assert.deepEqual((await seeAccess(x.id, MOTIVO)).documentos, []);
  await publishRules({ base: 1, values: { PAPERS_KEEP: 6 }, reason: "Teste" }); assert.equal((await seeAccess(x.id, MOTIVO)).documentos.length, 3); resetRules();
  const s = storageNow(); assert(s.quantos >= 0 && s.bytes >= 0); assert.equal((await testStorage()).ok, true);
});
