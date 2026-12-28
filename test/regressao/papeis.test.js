/** 25/12/2026. Papéis e planilhas: o que a equipe troca aparece nos novos, e o papel antigo sai como nasceu. */
import "../apoio/atalho.mjs";
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

const guardado = new Map();
globalThis.localStorage ??= { getItem: (k) => guardado.get(k) ?? null, setItem: (k, v) => guardado.set(k, String(v)), removeItem: (k) => guardado.delete(k) };
const { billPaper, moveSheet, receiptPaper } = await import("@/lib/bills"), { paper } = await import("@/lib/papers"), { publishConfig, resetConfig } = await import("@/services/config");
const { default: statement } = await import("@/lib/statement");
beforeEach(resetConfig);
const ler = (pages) => pages.map((p) => decodeURIComponent(p.src.split(",").slice(1).join(",")));
const S = { nome: "Mercado", razao: "Irmãos & Filhos", cnpj: "", unidades: [{ id: "c", nome: "Centro" }] };
const fatura = { id: "f", key: "2020-01", month: -1, fechadaEm: "2020-02-01", vencimento: "2020-02-05", status: "Paga", paidOn: "2020-02-03", method: "Pix", total: 88, taxa: 8, items: [{ id: "i", date: "2020-01-10", role: "caixa", unit: "c", hours: 4, pay: 80 }] };

test("a fatura antiga sai com os dados de antes da troca; a nova, com os de agora", () => {
  const antes = ler(billPaper(fatura, "2026-12-25", S)).join("");
  assert.match(antes, /Fatura de janeiro/); assert.match(antes, /Taxa do Ponto União/); assert.match(antes, /Irmãos &amp; Filhos/); assert.doesNotMatch(antes, /CNPJ|Não informado|a definir|Demonstração/);
  publishConfig({ empresa: { razao: "Ponto Ltda.", cnpj: "12345678000190", papel: "Outro fim.", nomeDaTaxa: "Taxa de serviço" }, contatos: { telefone: "1130000000" }, papeis: { fatura: { titulo: "Conta de {mes}" }, comprovante: { titulo: "Recibo", observacao: "Guarde." } } });
  assert.equal(ler(billPaper(fatura, "2026-12-25", S)).join(""), antes);
  const nova = ler(billPaper({ ...fatura, fechadaEm: "2099-02-01" }, "2026-12-25", S)).join("");
  for (const t of [/Conta de janeiro/, /Ponto Ltda\./, /12\.345\.678\/0001-90/, /Outro fim\./, /Taxa de serviço/, /\(11\) 3000-0000/]) assert.match(nova, t);
  assert.match(ler(receiptPaper({ ...fatura, name: "Janeiro", paidOn: "2099-02-03" }, S)).join(""), /Recibo.*Guarde\./s);
});
test("papel do trabalhador nunca traz o nome da taxa da empresa", () => {
  publishConfig({ empresa: { nomeDaTaxa: "Taxa de serviço" } });
  for (const kind of ["pix", "extrato", "informe", "aceite"]) assert.doesNotMatch(ler(paper({ kind, fields: [["Nome", "Lia"]], rows: [["Janeiro", "R$ 80,00"]] })).join(""), /Taxa de serviço|Taxa do Ponto/, kind);
});
test("vazio, 300 linhas e textos no limite: nada some e nada passa da folha", () => {
  assert.equal(paper({ kind: "gastos", fields: [["CNPJ", ""]], rows: [] }).length, 1);
  publishConfig({ empresa: { razao: "R".repeat(120), cnpj: "12345678000190", endereco: "Rua longa ".repeat(20), papel: "Fim ".repeat(50) }, papeis: { gastos: { titulo: "T".repeat(60), observacao: "Obs ".repeat(75) } } });
  const pages = ler(paper({ kind: "gastos", fields: [["Empresa", "Nome comprido ".repeat(8)]], rows: Array.from({ length: 300 }, (_, i) => [`Linha${i} ${"palavra ".repeat(12)}`, "R$ 99.999.999,99"]) }));
  const tudo = pages.join(""); for (let i = 0; i < 300; i++) assert.ok(tudo.includes(`Linha${i} `), `linha ${i}`);
  for (const y of tudo.matchAll(/<text x="\d+" y="([\d.]+)"/g)) assert.ok(+y[1] <= 1131, y[1]);
});
test("nas planilhas, nome de loja não vira fórmula nem coluna, e o nome da taxa pode ter ponto e vírgula", () => {
  publishConfig({ empresa: { nomeDaTaxa: "Serviço; extra" } });
  assert.match(moveSheet([], []), /Pessoas;"Serviço; extra";Valor/);
  const [, linha] = statement([{ date: "2026-12-01", fee: 0, items: [{ date: "2026-11-30", role: "caixa", place: '=SOMA(1;2)"', pay: 80 }] }]).split("\r\n");
  assert.match(linha, /"'=SOMA\(1;2\)"""/); assert.match(linha, /"80,00";"0,00"$/);
});
