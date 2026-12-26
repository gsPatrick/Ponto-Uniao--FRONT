/** 25/12/2026. O que a equipe liga, desliga e renomeia nas listas da empresa. O que já foi feito continua como estava. */
import "../apoio/atalho.mjs";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { beforeEach, test } from "node:test";

const guardado = new Map();
globalThis.localStorage ??= { getItem: (k) => guardado.get(k) ?? null, setItem: (k, v) => guardado.set(k, String(v)), removeItem: (k) => guardado.delete(k) };
const { configNow, publishConfig, resetConfig } = await import("@/services/config"), docs = await import("@/lib/docs"), { perkName, perksNow } = await import("@/lib/perks");
const { onlyOn, PARTS, partOn } = await import("@/lib/parts"), { NOMES, funcoesComRegra, mudancasDe } = await import("@/lib/regras-texto/mudancas"), { default: empresa } = await import("@/lib/regras-texto/empresa");
const regras = await import("@/lib/rules");
beforeEach(resetConfig);
const API = new URL("../../../Ponto-Uniao--API/src/config/conteudo/documentos.js", import.meta.url);

test("os documentos iniciais são os da API, com os mesmos textos e a mesma exigência", { skip: !existsSync(API) }, async () => {
  const { DOCUMENTOS } = await import(API);
  assert.deepEqual(configNow().documentos, JSON.parse(JSON.stringify(DOCUMENTOS)));
});
test("exigido trava, opcional aparece sem travar, desligado some; o do responsável e a procuração nunca somem", () => {
  const socio = { vinculo: "socio", arquivos: {} }, procurador = { ...socio, vinculo: "procurador" };
  assert.deepEqual(docs.neededPapers("empresa", socio), ["contrato", "frente", "verso"]); assert.deepEqual(docs.neededPapers("empresa", procurador), ["contrato", "frente", "verso", "procuracao"]);
  const [contrato, resp, proc] = configNow().documentos.empresa;
  publishConfig({ documentos: { empresa: [{ ...contrato, exigido: false }, { ...resp, ligado: false, exigido: false }, { ...proc, ligado: false }, { id: "alvara", name: "Alvará", hint: "Da prefeitura.", exigido: true }] } });
  assert.deepEqual(docs.neededPapers("empresa", procurador), ["frente", "verso", "doc:alvara"]);
  assert.deepEqual(docs.signupDocs("empresa", procurador).map((d) => d.id), ["contrato-social", "responsavel", "procuracao", "alvara"]);
  assert.deepEqual(docs.paperOf("empresa", procurador, "doc:alvara"), { label: "Alvará", hint: "Da prefeitura.", photo: false });
  assert.deepEqual(docs.sentDocs("empresa", { ...socio, arquivos: { frente: {}, "doc:alvara": {} } }), { alvara: "ok" }, "meio documento não conta como enviado");
});
test("quem já estava no cadastro continua com a lista do dia em que começou", () => {
  const [contrato, resp, proc] = configNow().documentos.empresa, d = { vinculo: "socio", arquivos: {}, comeco: "2026-12-01T10:00:00.000Z" };
  publishConfig({ documentos: { empresa: [contrato, resp, proc, { id: "alvara", name: "Alvará", hint: "", exigido: true }] } });
  assert.deepEqual(docs.neededPapers("empresa", d), ["contrato", "frente", "verso"]);
  assert.deepEqual(docs.neededPapers("empresa", { ...d, comeco: "2099-01-01T10:00:00.000Z" }), ["contrato", "frente", "verso", "doc:alvara"]);
});
test("documento estranho guardado no aparelho não derruba nem tira o obrigatório", () => {
  publishConfig({ documentos: { empresa: [null, 3, { id: "" }, { id: "novo" }, { id: "x", name: "X".repeat(80) }], autonomo: "nada" } });
  assert.deepEqual(configNow().documentos.empresa.map((d) => d.id), ["responsavel", "x"]); assert.equal(configNow().documentos.autonomo.length, 4);
});
test("benefício desligado sai das escolhas; a missão antiga mostra o nome do dia dela", () => {
  publishConfig({ opcoes: { oferece: [["lanche", "Café da tarde"]] }, desligados: { oferece: [["refeicao", "Refeição"]] } });
  assert.deepEqual(perksNow(), [["lanche", "Café da tarde"]]);
  assert.equal(perkName("lanche", "2026-01-01T10:00"), "Lanche"); assert.equal(perkName("lanche", "2099-01-01T10:00"), "Café da tarde");
  assert.equal(perkName("refeicao", "2099-01-01T10:00"), "Refeição"); assert.equal(perkName("sumiu"), "sumiu");
});
test("parte desligada sai da lista; item sem parte fica", () => {
  for (const nome of Object.values(PARTS)) assert.equal(typeof regras[nome], "boolean", nome);
  const lista = [{ id: "a" }, { id: "b", part: "cursos" }];
  assert.deepEqual(onlyOn(lista, { COURSES: false }).map((x) => x.id), ["a"]); assert.equal(onlyOn(lista, { COURSES: true }).length, 2); assert.equal(partOn("cursos"), true);
});
test("o nome da taxa vem do painel nas mudanças e nas exceções, e nunca chega ao autônomo", () => {
  const v = [{ versao: 2, em: "", mudou: [{ regra: "COMPANY_FEE", antes: 10, depois: 12 }] }], fora = [{ nome: "Caixa", regras: { COMPANY_FEE: 5 } }];
  assert.equal(mudancasDe("empresa", v, "Taxa de serviço")[0].itens[0].nome, "Taxa de serviço"); assert.equal(mudancasDe("empresa", v)[0].itens[0].nome, NOMES.COMPANY_FEE[1]);
  assert.match(funcoesComRegra("empresa", fora, null, "Taxa de serviço").points[0][1], /^Taxa de serviço: 5%/);
  assert.deepEqual(mudancasDe("autonomo", v, "Taxa de serviço"), []); assert.equal(funcoesComRegra("autonomo", fora, null, "Taxa de serviço"), false);
});
test("com os cursos desligados, as Regras da empresa não falam de curso", () => {
  const ler = (COURSES) => JSON.stringify(empresa({ ...regras, COURSES, EXCEPTIONS: [], ROLES: [], FEE_EXAMPLE: [80, 8, 88] }).find((t) => t.id === "publicar").points);
  assert.match(ler(true), /pedir curso, nota/); assert.match(ler(false), /pedir nota mínima/); assert.doesNotMatch(ler(false), /curso/i);
});
test("bloqueada: o texto pronto da API vale no lugar do daqui, e some quando a conta volta", async () => {
  const { blockedWhy } = await import("@/lib/blocked"), contaBloqueio = { divida: false, vencida: true, texto: "Texto do dia do bloqueio.", caminho: "/empresa/configuracoes?topico=ajuda" }, s = { conta: "bloqueada", contaOrigem: "equipe", contaMotivo: "", contaBloqueio };
  const w = blockedWhy([], s, "2026-12-09"); assert.deepEqual([w.text, w.debt, w.late, w.go], [contaBloqueio.texto, false, true, [contaBloqueio.caminho, "Falar com o suporte"]]);
  assert.doesNotMatch(blockedWhy([], { ...s, contaBloqueio: undefined }, "2026-12-09").text, /Texto do dia/);
});
test("estorno: o ponto entra só quando falta entre o motivo e a função", async () => {
  const { joined, refunded } = await import("@/lib/bills"), longo = "Combinado com a loja depois de uma conversa longa pelo telefone";
  for (const [fim, espera] of [["", ". "], [".", ". "], ["?", "? "], ["!", "! "], ["…", "… "], [" ", ". "], [". ", ". "]]) assert.equal(refunded([{ kind: "estorno", text: longo + fim, detail: "Caixa, Qui, 03/12" }])[0].detail, `${longo}${espera}Caixa, Qui, 03/12`);
  assert.equal(joined(["Tudo certo.", "", "Vila Nova", "03/12"]), "Tudo certo. Vila Nova. 03/12"); assert.equal(joined([longo, ""]), longo);
});
