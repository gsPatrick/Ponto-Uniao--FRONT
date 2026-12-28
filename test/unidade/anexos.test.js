/** Anexos do suporte: tipo pelo conteúdo, limites e a conversa que mostra o que chegou. */
import assert from "node:assert/strict";
import { test } from "node:test";

const { attachMax, attachText, kindOf, nameAs, pdfTooBig, prepare } = await import("@/lib/attach");
const { lastText, talkOf } = await import("@/components/app/Support/tickets");

const bytes = (...x) => new Uint8Array(x.flatMap((v) => (typeof v === "string" ? [...v].map((c) => c.charCodeAt(0)) : [v])));
const pdf = (size) => new File(["%PDF-1.7", new Uint8Array(size - 8)], "nota.PDF", { type: "image/png" });

test("o tipo vem do conteúdo, e não do nome", () => {
  assert.equal(kindOf(bytes("%PDF-1.7")), "pdf");
  assert.equal(kindOf(bytes(0xff, 0xd8, 0xff, 0xe0)), "jpg");
  assert.equal(kindOf(bytes(0x89, "PNG", 13, 10, 26, 10)), "png");
  assert.equal(kindOf(bytes("RIFF", 1, 2, 3, 4, "WEBP")), "webp");
  assert.equal(kindOf(bytes(0, 0, 0, 24, "ftypheic")), "heic");
  assert.equal(kindOf(bytes(0, 0, 0, 24, "ftypmp42")), "", "vídeo não entra");
  for (const text of ["<svg xmlns=", "<!doctype html>", "MZ", ""]) assert.equal(kindOf(bytes(text)), "", text);
});
test("PDF: 5 MB exatos entram, um byte a mais não", async () => {
  assert.equal(attachMax(), 5 * 1024 * 1024);
  const ok = await prepare(pdf(attachMax()));
  assert.deepEqual([ok.name, ok.type, ok.size], ["nota.pdf", "application/pdf", attachMax()]);
  await assert.rejects(prepare(pdf(attachMax() + 1)), (e) => e.refused && /Cabem até 5 MB/.test(e.message));
  assert.equal(pdfTooBig(1), "");
});
test("vazio e disfarçado são recusados com frase simples", async () => {
  await assert.rejects(prepare(new File([], "a.jpg")), (e) => e.refused && /vazio/.test(e.message));
  await assert.rejects(prepare(new File(["<svg/>"], "a.jpg", { type: "image/jpeg" })), (e) => e.refused && /foto \(JPG, PNG ou WEBP\) ou um PDF/.test(e.message));
});
test("o nome troca só o final", () => {
  assert.equal(nameAs("IMG_1.HEIC", "jpg"), "IMG_1.jpg");
  assert.equal(nameAs("conta.v2.png", "jpg"), "conta.v2.jpg");
  assert.equal(nameAs("", "pdf"), "arquivo.pdf");
});
test("mensagem só com anexo aparece na conversa e na lista", () => {
  const foto = { id: "1", tipo: "imagem", nome: "a.jpg", tamanho: 1 }, nota = { id: "2", tipo: "pdf", nome: "nota.pdf", tamanho: 1 };
  const pedido = { texto: "Oi", data: "2026-12-25", conversa: [{ de: "voce", texto: "", anexos: [foto] }, { de: "voce", texto: "" }] };
  assert.equal(talkOf(pedido).length, 2);
  assert.equal(lastText(pedido), "Foto");
  assert.equal(attachText([nota]), "nota.pdf");
  assert.equal(attachText([foto, nota]), "2 anexos");
  assert.deepEqual(talkOf({ texto: "Oi", anexos: [nota] })[0].anexos, [nota]);
});
