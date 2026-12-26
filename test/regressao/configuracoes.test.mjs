/** Erros já corrigidos em Configurações, na moldura e no caminho até a API. */
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const RAIZ = new URL("../../", import.meta.url);
/** "@/lib/x" vira o arquivo do projeto, como no Next. */
registerHooks({ resolve(nome, contexto, seguir) {
  if (contexto.parentURL?.includes("/node_modules/") || (!nome.startsWith("@/") && !nome.startsWith("."))) return seguir(nome, contexto);
  const base = nome.startsWith("@/") ? new URL(nome.slice(2), RAIZ) : new URL(nome, contexto.parentURL);
  const achado = ["", ".js", "/index.js"].map((fim) => new URL(base.href + fim)).find((u) => /\.\w+$/.test(u.pathname) && existsSync(fileURLToPath(u)));
  return achado ? { url: achado.href, format: "module", shortCircuit: true } : seguir(nome, contexto);
} });
const { api } = await import("@/lib/api");
const { explain } = await import("@/lib/problems");
const { isOld } = await import("@/components/app/OldApp/version");
const { owesTerms, termsNow } = await import("@/components/app/Terms/now");
const { LEGAL_VERSION } = await import("@/lib/legal/meta");
const { default: MESSAGES } = await import("@/lib/push/messages").then((m) => ({ default: m.default ?? m.MESSAGES }));

// 25/12/2026: a recusa de excluir a conta traz o que falta resolver, mas o caminho até a API jogava a lista fora.
test("a recusa da API chega à tela com o campo e com o que falta resolver", async () => {
  const real = globalThis.fetch, pendencias = [{ id: "missao", texto: "Termine a missão." }];
  globalThis.fetch = async () => new Response(JSON.stringify({ error: "pendente", message: "Falta resolver.", pendencias, campo: "senha" }), { status: 422 });
  try { await assert.rejects(api("POST", "/conta/excluir", {}), (e) => { assert.deepEqual(e.pendencias, pendencias); assert.equal(e.campo, "senha"); assert.equal(e.status, 422); return true; }); } finally { globalThis.fetch = real; }
});
// 25/12/2026: a conta inativada (403) aparecia com o título da conta suspensa (409), que é outra situação.
test("conta inativada e conta suspensa têm títulos diferentes", () => {
  assert.equal(explain({ code: "conta-suspensa", status: 403, message: "x" }).title, "Conta inativada");
  assert.equal(explain({ code: "conta-suspensa", status: 409, message: "x" }).title, "Conta suspensa");
  assert.equal(explain({ code: "suspensa", status: 422, message: "x" }).title, "Reservas suspensas");
});
// 25/12/2026: a moldura comparava com a versão guardada no aplicativo, e não com a que o servidor pede.
test("os termos são pedidos pela versão do servidor, e a do aplicativo só vale sem resposta dele", () => {
  const settings = { aceite: LEGAL_VERSION, termos: { versao: "9.9", mudancas: [] } };
  assert.equal(owesTerms(settings, "autonomo"), true); assert.equal(owesTerms({ ...settings, aceite: "9.9" }, "autonomo"), false);
  assert.equal(owesTerms({ aceite: LEGAL_VERSION }, "empresa"), false); assert.equal(termsNow({}, "empresa").version, LEGAL_VERSION);
});
test("aplicativo antigo: compara número por número, e vazio não pede nada", () => {
  for (const [min, agora, velho] of [["", "0.1.0", false], ["0.1.0", "0.1.0", false], ["0.1.1", "0.1.0", true], ["0.10.0", "0.9.9", true], ["0.9.9", "0.10.0", false], ["1.0.0", "0.99.99", true]]) assert.equal(isOld(min, agora), velho, `${min} e ${agora}`);
});
// 25/12/2026: os avisos do celular diziam "vaga" e "Caixa". O autônomo também nunca lê sobre a taxa que a empresa paga.
test("os avisos do celular falam em missão, sem valor, sem taxa e sem sobra de código", async () => {
  const { say } = await import("@/lib/push/compose");
  const dados = { role: "Operador de caixa", when: "Hoje, 14h às 18h", place: "Mercado Modelo", unit: "Centro", name: "Caio", left: "3 horas", until: "28/12, às 14h", month: "Dezembro" }; let lidos = 0;
  for (const [area, tipos] of Object.entries(MESSAGES)) for (const [tipo, m] of Object.entries(tipos)) {
    if (!m.aviso) continue;
    const { title, body, action = "" } = say(area, tipo, dados), tudo = `${title}. ${body} ${action}`; lidos++;
    assert(!/\bvagas?\b|\bCaixa\b/.test(tudo), `${area} ${tipo}: ${tudo}`); assert(!/NaN|undefined|\[object|R\$|nbsp;|[{}]|(^|[\s.]), /.test(tudo), `${area} ${tipo}: ${tudo}`);
    if (area === "autonomo") assert(!/taxa|\b10\s?%/i.test(tudo), tipo);
  }
  assert(lidos >= 10, `só ${lidos} lidos`);
});
// 25/12/2026: a equipe pode voltar para a fatura com o aplicativo aberto, e o exemplo de aviso não pode falar do que não existe.
test("o exemplo de aviso da empresa segue a regra de agora: recarga com saldo, fatura com fatura", async () => {
  const { samplesOf } = await import("@/lib/push/messages"); const { applyRules, FIRST_RULES } = await import("@/lib/rules");
  assert.deepEqual([samplesOf("empresa").includes("recarga"), samplesOf("empresa").includes("fatura")], [true, false]);
  applyRules({ ...FIRST_RULES, BILLING: true });
  try { assert.deepEqual([samplesOf("empresa").includes("recarga"), samplesOf("empresa").includes("fatura")], [false, true]); } finally { applyRules(FIRST_RULES); }
});
// 25/12/2026: a versão do texto subiu e a conta de exemplo, com "0.1" escrito à mão, abria com a folha "Os termos mudaram".
test("a conta de exemplo já aceitou os termos de agora, e uma regra citada neles pede novo aceite", async () => {
  const { DEFAULTS } = await import("@/services/settings"); const { versaoLegal } = await import("@/lib/regras-texto/frases");
  for (const area of ["autonomo", "empresa"]) assert.equal(owesTerms(DEFAULTS, area), false);
  const nova = versaoLegal(LEGAL_VERSION, [{ versao: 2, mudou: [{ regra: "CANCEL_UNTIL" }] }]);
  assert.notEqual(nova, LEGAL_VERSION); assert.equal(owesTerms({ ...DEFAULTS, termos: { versao: nova } }, "autonomo"), true);
});
// 25/12/2026: a tela deixava o último Responsável tentar sair, e convite pendente não pode contar como alguém no papel.
const { leaveStop } = await import("@/services/company");
test("deixar a empresa: o último Responsável que já entrou não sai, e convite pendente não conta", () => {
  const g = (id, papel, convite) => ({ id, nome: id, email: `${id}@x.com`, papel, unidade: "", ...(convite && { convite }) });
  const com = (quem, ...gestores) => leaveStop({ quem, gestores });
  assert.deepEqual(com("a", g("a", "dono")), { others: false });
  assert.deepEqual(com("a", g("a", "dono"), g("b", "dono", true)), { others: false }, "convite pendente");
  assert.deepEqual(com("a", g("a", "dono"), g("b", "gerente")), { others: true }, "há a quem passar o papel");
  assert.equal(com("a", g("a", "dono"), g("b", "dono")), null); assert.equal(com("b", g("a", "dono"), g("b", "gerente")), null);
});
// 25/12/2026: a recusa por algo que mudou (422) não tinha saída, e dado inválido (400) mandava "tentar de novo" a mesma coisa.
test("o que já mudou leva a ver como ficou, e dado inválido pede para conferir", () => {
  for (const code of ["horas-confirmadas", "situacao", "ja-comecou", "missao-cancelada", "vagas", "ja-avaliou", "extra-pedida"]) {
    const r = explain({ code, status: 422, message: "Texto da API." }); assert.deepEqual([r.title, r.next, r.text], ["A situação mudou", "atualizar", "Texto da API."], code);
  }
  const r = explain({ code: "dado-invalido", status: 400, message: "Falta o dia." }); assert.deepEqual([r.title, r.next, r.text], ["Confira os dados", null, "Falta o dia."]);
  assert.equal(explain({ code: "outra-recusa", status: 422, message: "x" }).next, null, "as outras recusas não mudam");
});
// 25/12/2026: quem excluiu a conta continuava com retrato nas telas da empresa, e a foto que a API manda era ignorada.
const { face, photoOf } = await import("@/lib/faces");
test("foto: quem excluiu a conta fica sem, a da API vale, e sem nenhuma entra o retrato de exemplo", () => {
  const p = { id: "p9", name: "Caio Souza" };
  assert.equal(photoOf(p), face(p.name)); assert.equal(photoOf({ ...p, foto: "/v1/fotos/p9/128" }), "/v1/fotos/p9/128");
  assert.equal(photoOf({ ...p, foto: "" }), "", "a pessoa escondeu a foto"); assert.equal(photoOf({ ...p, gone: true, foto: "/v1/fotos/p9/128" }), "");
});
// 25/12/2026: dois casos do Simular levavam a "/empresa/publicar", que não existe. A tela é "/empresa/nova".
const { globSync, readFileSync } = await import("node:fs");
test("todo caso do Simular leva a uma tela que existe", () => {
  const cwd = fileURLToPath(RAIZ), telas = new Set(globSync("app/**/page.js", { cwd }).map((p) => `/${p.split("/").slice(1, -1).filter((x) => !/^\(.*\)$/.test(x)).join("/")}`));
  const fontes = ["components/app/Simulate/demo.js", "components/company/CompanyBills/cases.js", "components/company/CompanySettings/CompanySettings.js", "components/worker/WorkerSettings/WorkerSettings.js"];
  const enderecos = fontes.flatMap((f) => [...readFileSync(new URL(f, RAIZ), "utf8").matchAll(/["`](\/(?:empresa|autonomo|\$\{area\})(?:\/[\w-]+)*)/g)].map((m) => [f, m[1]]));
  assert.ok(enderecos.length > 10, "a leitura achou os endereços");
  for (const [f, e] of enderecos) for (const area of e.includes("${area}") ? ["empresa", "autonomo"] : [""]) assert.ok(telas.has(e.replace("${area}", area)), `${f}: ${e}`);
});
// 25/12/2026: quem já tinha aceitado a 0.2 lia as mudanças dela de novo, embaixo da regra trocada.
const { mudancasDesde } = await import("@/lib/regras-texto/mudancas");
test("o pedido de novo aceite mostra só o que veio depois da versão aceita", () => {
  const troca = (versao, regra, antes, depois) => ({ versao, em: "2026-12-25T12:00:00Z", mudou: [{ regra, antes, depois }] }), textos = [["Texto da 0.2", "Resumo."]];
  const nomes = (aceita, ...versoes) => mudancasDesde("autonomo", aceita, { base: "0.2", versoes, textos }).map(([n]) => n), A = troca(2, "CANCEL_UNTIL", 2, 4), B = troca(3, "BOOK_AHEAD", 5, 7);
  assert.deepEqual(nomes("0.2", A), ["Cancelar sem falta, antes do início"]); assert.deepEqual(nomes("0.2.2", B, A), ["Dias à frente para reservar"]);
  assert.deepEqual(nomes("0.1", A), ["Cancelar sem falta, antes do início", "Texto da 0.2"]); assert.equal(nomes("", A).length, 2);
  assert.deepEqual(nomes("0.2.3", troca(4, "BOOK_AHEAD", 7, 5), troca(5, "BOOK_AHEAD", 5, 7)), ["As regras voltaram ao que eram"]); assert.equal(nomes("0.20", A).length, 2, "0.20 não é 0.2");
});
// 25/12/2026: sem internet, a regra guardada parecia a de agora.
const { keptText } = await import("@/lib/regras-vistas");
test("regras sem internet: as duas telas ficam guardadas, e a frase diz de quando são", () => {
  const worker = readFileSync(new URL("pwa/worker.js", RAIZ), "utf8"); for (const area of ["autonomo", "empresa"]) assert.match(worker, new RegExp(`${area}: \\[[^\\]]*"/regras"`), area);
  assert.match(keptText("2026-12-25T14:05:00"), /25 de dezembro de 2026, às 14:05/); for (const x of ["", "estragado"]) { assert.doesNotMatch(keptText(x), /Invalid|NaN/); assert.match(keptText(x), /podem ter mudado/); }
});
// 25/12/2026: "Restaurar" desligava as duas etapas e trazia de volta um aparelho que já tinha saído.
globalThis.localStorage ??= (() => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; })();
const { companyStore, workerStore } = await import("@/services/settings");
test("restaurar os ajustes não mexe na proteção da conta nem no que decide se um documento vale", () => {
  for (const store of [workerStore, companyStore]) {
    const antes = store.get(), certo = { duasEtapas: true, biometria: true, outroAparelho: false, documentos: { responsavel: "analise" }, trocados: { responsavel: "2026-12-20" }, recusados: { contrato: "Ilegível." } };
    store.save({ ...certo, silencio: true }); store.restore();
    try { for (const [k, v] of Object.entries(certo)) assert.deepEqual(store.get()[k], v, k); assert.equal(store.get().silencio, false, "a opção comum volta ao padrão"); } finally { store.save(antes); }
  }
});
test("cada caso do autônomo no Simular liga, desliga, e Recomeçar desfaz todos", async () => {
  const { resetCases, workerCases } = await import("@/components/app/Simulate/demo"), { getSnapshot, resetDemo } = await import("@/services/missions");
  const casos = () => workerCases(workerStore.get(), getSnapshot()), caso = (id) => casos().find((c) => c.id === id);
  resetDemo(); for (const { id, off } of casos()) {
    assert.ok(!off, `${id}: ${off}`); assert.equal(caso(id).on, false, `${id} começa desligado`);
    caso(id).set(true); assert.equal(caso(id).on, true, `${id} liga`); caso(id).set(false); assert.equal(caso(id).on, false, `${id} desliga`);
    caso(id).set(true); resetDemo(); resetCases(); assert.equal(caso(id).on, false, `${id}: Recomeçar`);
  }
});
// 25/12/2026: sem o endereço, a distância é vazia, e a conta com ela embaralhava os avisos de missão perto.
test("avisos de missão perto: sem distância, a ordem é a da data, e a mais perto vem antes de quem não tem distância", async () => {
  const { byKm } = await import("@/lib/missions"), m = (id, km, date) => ({ id, km, date, start: 9 });
  assert.deepEqual([m("c", null, "2026-12-29"), m("b", null, "2026-12-27"), m("a", 9, "2026-12-30")].toSorted(byKm).map((x) => x.id), ["a", "b", "c"]);
  assert.match(readFileSync(new URL("lib/push/auto.js", RAIZ), "utf8"), /\.sort\(byKm\)/);
});
test("reserva recusada porque algo mudou leva a ver como ficou, e o bloqueio da equipe não manda tentar de novo", () => {
  for (const code of ["requisitos", "horario-ocupado", "perdeu-lugar", "seguidas", "documento-em-analise", "carteira-em-analise", "fora-da-janela"]) assert.equal(explain({ code, status: 422, message: "x" }).next, "atualizar", code);
  assert.equal(explain({ code: "fale-com-suporte", status: 422, message: "x" }).next, null); assert.equal(explain({ code: "fora-do-ar", status: 502, message: "x" }).title, "Fora do ar agora");
});
test("conta desativada no Simular libera os lugares das turmas que ainda vão começar, e guarda as que já foram", async () => {
  const { resetCases, sharedCases } = await import("@/components/app/Simulate/demo"), { demoClasses } = await import("@/services/classes"), { ME } = await import("@/services/missions");
  const minhas = () => workerStore.get().turmas.filter((t) => t.people.some((p) => p.id === ME)).map((t) => t.id), caso = () => sharedCases("autonomo", workerStore, workerStore.get()).find((c) => c.id === "desativada");
  demoClasses("minhas"); assert.ok(minhas().includes("m1")); caso().set(true);
  assert.ok(!minhas().includes("m1") && minhas().includes("m4")); caso().set(false); assert.ok(!minhas().includes("m1"), "reativar não devolve"); resetCases();
});
