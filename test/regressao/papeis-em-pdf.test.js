/** 28/12/2026: os documentos baixavam como imagem, crus, e o extrato listava Pix que não entravam no total. */
import "../apoio/atalho.mjs";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";

const { pdfOf } = await import("@/lib/pdf"), { paper, acceptancePdf } = await import("@/lib/papers");
const ler = (f) => readFileSync(f, "utf8"), texto = (pages) => pages.map((p) => decodeURIComponent(p.src.split(",").slice(1).join(","))).join("");

test("o PDF montado na tela tem uma folha A4 por página, e o índice aponta para o lugar certo", () => {
  const pdf = Buffer.from(pdfOf([1, 2, 3].map((n) => ({ width: 1600, height: 2262, bytes: new Uint8Array([255, 216, n, 255, 217]) })))).toString("latin1");
  assert.match(pdf, /^%PDF-1\.4/); assert.match(pdf, /%%EOF\n$/); assert.equal(pdf.match(/\/Type \/Page /g).length, 3); assert.equal(pdf.match(/MediaBox \[0 0 595\.28 841\.89\]/g).length, 3);
  const tabela = Number(pdf.match(/startxref\n(\d+)/)[1]); assert.equal(pdf.slice(tabela, tabela + 4), "xref");
  [...pdf.slice(tabela).matchAll(/^(\d{10}) 00000 n/gm)].forEach(([, at], i) => assert.ok(pdf.startsWith(`${i + 1} 0 obj`, Number(at)), `objeto ${i + 1}`));
});
test("todo papel do sistema baixa em PDF, e diz onde a API entrega o dela", () => {
  assert.match(ler("components/organisms/DocumentViewer/DocumentViewer.js"), /page\?\.paper\) await savePaper/); assert.match(ler("components/app/DataCenter/DataCenter.js"), /d\.make\) await savePaper/);
  for (const f of ["components/worker/WorkerData/WorkerData.js", "components/company/CompanyData/CompanyData.js", "components/company/CompanyBills/Papers.js"]) {
    const s = ler(f), feitos = s.match(/make: \(\) => (?!acceptance)/g).length; assert.equal(s.match(/pdf: ["`]\//g).length, feitos, f);
  }
  assert.equal(acceptancePdf("aceite-conta-propria", { id: "x" }), "/termos/aceites/x.pdf?texto=conta-propria"); assert.equal(acceptancePdf("aceite-termos"), "");
});
test("no extrato, o que está a caminho vem à parte e diz que não entra no total", () => {
  assert.match(ler("components/worker/WorkerData/WorkerData.js"), /title: "A caminho".*não entra no total.*sending/s);
});
test("o papel mostra partes, somas e total, e continua na outra página com o nome", () => {
  const p = paper({ kind: "gastos", hero: ["Total", "R$ 10,00"], status: { text: "Paga", tone: "certo" }, fields: [], rows: [{ title: "Quem trabalhou", value: "R$ 9,00" }, ...Array.from({ length: 40 }, (_, i) => [`Pessoa ${i}`, "R$ 1,00", { date: "01/12", sub: "Caixa" }])], sums: [["Pessoas", "R$ 9,00"]], total: ["Total", "R$ 10,00"], notice: "Fim." });
  assert.ok(p.length > 1 && p.every((x) => x.paper)); const t = texto(p);
  for (const x of ["Quem trabalhou", "Pessoa 39", "01/12", "Pessoas", "Fim.", `Página ${p.length} de ${p.length}`]) assert.ok(t.includes(x), x);
});
test("a tela usa as letras da marca que existem no site", () => {
  const tem = readdirSync("public/email/fontes"); for (const f of ["bricolage.woff2", "instrument.woff2"]) assert.ok(tem.includes(f));
});
test("o nome do arquivo diz o dia ou o mês, e nunca um código", () => {
  assert.match(ler("components/worker/WorkerData/WorkerData.js"), /file: `comprovante-pix-\$\{payDay\(p\)\}`/); assert.match(ler("components/company/CompanyData/CompanyData.js"), /file: `fatura-\$\{b\.key\}`/);
  assert.match(ler("components/app/DataCenter/DataCenter.js"), /d\.file \?\? d\.id/); assert.match(ler("components/app/DataCenter/Sheets.js"), /item\.file \?\? item\.id/);
});
