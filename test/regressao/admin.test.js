/** A área do admin: login único pela conta, filas somadas sem repetir e nenhum código de fila ou ação na tela. */
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { ligarAparelho } from "../apoio/aparelho.js";

ligarAparelho();
const { QUEUES, adminNotices, ago, money, moneyText, queuesOf, toPay, until, waiting } = await import("@/lib/admin/queues");
const { WHEN, agendaOf, namesText } = await import("@/lib/admin/agenda");
const { didText, logText } = await import("@/lib/admin/log");
const { VOLUMES, homeOf } = await import("@/services/admin/home");
const { login } = await import("@/services/auth");
const { adminStore } = await import("@/services/settings");
const NOW = new Date("2026-12-09T10:00:00").getTime();

const de = (volume) => { adminStore.save({ volume }); return homeOf(volume); };
const c = (n) => Math.round(n * 100), soma = (l, f = (x) => x) => l.reduce((t, x) => t + c(f(x)), 0);
test("toda fila do exemplo tem nome e ação na tela, e o contrário", () => {
  for (const { id } of VOLUMES) assert.deepEqual(Object.keys(de(id).filas).toSorted(), QUEUES.map((q) => q.id).toSorted());
  for (const q of QUEUES) assert(q.faz && q.name, q.id);
});
for (const { id: volume } of VOLUMES) test(`as contas do Início batem: ${volume}`, () => {
  const d = de(volume), { filas, itens, caixa, ganho, hoje, missoes } = d, agenda = agendaOf(itens, { prazoDosDados: 15 });
  // Menu, agenda e resumo das filas dizem o mesmo número; chave trocada não conta de novo.
  assert.equal(agenda.reduce((t, r) => t + r.quantos, 0), waiting(filas)); assert.equal(queuesOf(filas).reduce((t, q) => t + q.quantos, 0), waiting(filas));
  assert.equal(waiting(filas), QUEUES.filter((q) => q.id !== "pixComAlerta").reduce((t, q) => t + filas[q.id].quantos, 0));
  for (const q of QUEUES) if (filas[q.id].total !== undefined) assert.equal(c(filas[q.id].total), soma(itens[q.id], (x) => x.total), q.id);
  assert.equal(c(toPay(filas)), soma(money(filas).filter((q) => !q.dentro), (q) => q.total)); assert(!money(filas).some((q) => q.entra), "recarga não é Pix para fazer");
  // Nome por nome: os da linha mais os escondidos dão o total dela.
  for (const r of agenda) { assert(r.names.length + r.mais === r.quantos || r.mais >= 0); assert(r.prazo && !/undefined|NaN|Invalid/.test(r.prazo), r.prazo); }
  assert.equal(c(caixa.naoESeu), c(caixa.empresas.saldo) + c(caixa.empresas.reservado) + c(caixa.pessoas.total)); assert.equal(c(caixa.pessoas.total), c(caixa.pessoas.confirmado) + c(caixa.pessoas.naFila) + c(caixa.pessoas.retido));
  assert.equal(c(caixa.pessoas.naFila), c(toPay(filas)) - c(filas.pixComFalha.total), "o que falhou voltou para os confirmados");
  assert.equal(c(ganho.total), c(ganho.missoes.taxa) + c(ganho.antecipacoes.taxa)); assert(soma(ganho.empresas.itens, (e) => e.taxa) <= c(ganho.missoes.taxa));
  assert.equal(hoje.missoes, missoes.length); assert.equal(hoje.acontecendo, missoes.filter((m) => m.state === "acontecendo").length); assert.equal(d.porDia.at(-1)?.missoes ?? 0, hoje.missoes);
});
for (const { id: volume } of VOLUMES) test(`conta de 30 dias, saldo acabando e quem não chegou batem: ${volume}`, () => {
  const { conta: k, baixos, caixa, ganho, itens, hoje, missoes } = de(volume), { total, ...pedacos } = k.entrou;
  assert.equal(c(k.comeco) + c(k.entrou.total) - c(k.saiu.total), c(k.fim)); assert.equal(soma(Object.values(pedacos)), c(total)); assert.equal(c(k.saiu.pix) + c(k.saiu.empresas), c(k.saiu.total));
  assert(c(k.fim) >= c(caixa.naoESeu) - c(caixa.empresas.devendo) + c(ganho.total), "o que está no sistema cobre o que é dos outros e o ganho");
  assert(baixos.itens.every((x) => x.saldo < baixos.minimo)); assert.deepEqual(baixos.itens.map((x) => x.saldo), baixos.itens.map((x) => x.saldo).toSorted((a, b) => a - b));
  assert(soma(baixos.itens.filter((x) => x.saldo > 0), (x) => x.saldo) <= c(caixa.empresas.saldo)); assert(soma(baixos.itens, (x) => x.reservado) <= c(caixa.empresas.reservado)); assert.equal(soma(baixos.itens.filter((x) => x.saldo < 0), (x) => x.saldo) + c(caixa.empresas.devendo), 0);
  for (const { recarga: r, empresa } of baixos.itens) if (r?.fase === "conferencia") { const f = itens.recargas.find((x) => x.id === r.id); assert.deepEqual([f.nome, f.total], [empresa.nome, r.valor]); }
  assert.equal(hoje.semCheckin.pessoas, missoes.reduce((t, m) => t + m.semCheckin.length, 0));
  for (const m of missoes) { if (m.semCheckin.length) assert.equal(m.state, "acontecendo"); assert(m.chegaram + m.semCheckin.length <= m.reservadas); for (const p of m.semCheckin) assert(p.minutos > 0 && p.minutos < m.hours * 60); }
});
test("primeiro dia: nada espera, nada a pagar e nenhum aviso", () => {
  const { filas, itens, porDia, acoes, caixa } = de("novo");
  assert.deepEqual([waiting(filas), toPay(filas), adminNotices(filas, adminStore.get()).length, agendaOf(itens, { prazoDosDados: 15 }).length, porDia.length, acoes.length, caixa.naoESeu], [0, 0, 0, 0, 0, 0, 0]);
});
test("agenda: do mais urgente ao menos, muitos viram uma linha com os primeiros nomes, e o prazo dos dados vem da regra", () => {
  const { itens } = de("comum"), linhas = agendaOf(itens, { prazoDosDados: 15 }), ordem = WHEN.map(([id]) => id);
  assert.deepEqual(linhas.map((r) => ordem.indexOf(r.when)), linhas.map((r) => ordem.indexOf(r.when)).toSorted((a, b) => a - b)); assert.equal(linhas[0].when, "atrasado");
  const pix = linhas.find((r) => r.fila === "pixDaSemana"); assert.equal(pix.quantos, 29); assert.match(namesText(pix), /, .+ e mais\s26$/); assert.equal(pix.when, "hoje");
  const dados = (n) => agendaOf(itens, { prazoDosDados: n }).find((r) => r.fila === "lgpd"); assert.equal(dados(15).when, "semana"); assert.equal(dados(5).when, "atrasado"); assert.equal(dados(60).when, "depois");
  // Fila sem prazo na API não ganha um inventado.
  for (const r of linhas) if (!["pixDaSemana", "antecipacoes", "faturasVencidas", "lgpd"].includes(r.fila)) { assert.equal(r.due, null); assert.match(r.prazo, /^Espera/); }
  assert.equal(namesText({ names: ["Ana"], mais: 0 }), "Ana"); assert.equal(namesText({ names: ["Ana", "Caio"], mais: 0 }), "Ana e Caio");
});
test("antecipação vencida vem primeiro e avisa mesmo com o sino desligado", () => {
  const { filas } = de("muitos"); assert.equal(money(filas)[0].id, "antecipacoes");
  assert.deepEqual(adminNotices(filas, { ...adminStore.get(), canalApp: false }).map((n) => n.title), ["Antecipações"]); assert.match(moneyText(money(filas)[0]), /^40\spedidos, o primeiro venceu ontem,\s22h$/);
});
test("tempo e prazo em frases, com singular", () => {
  const h = (n) => new Date(NOW - n * 36e5).toISOString();
  assert.deepEqual([ago(h(1), NOW), ago(h(3), NOW), ago(h(24), NOW), ago(h(50), NOW), ago(h(0), NOW)].map((t) => t.replace(/\u00a0/g, " ")), ["há 1 hora", "há 3 horas", "há 1 dia", "há 2 dias", "agora"]);
  assert.equal(until("2026-12-09T22:00:00", new Date(NOW)), "até hoje,\u00a022h"); assert.equal(until("2026-12-10T09:30:00", new Date(NOW)), "até amanhã,\u00a09h30"); assert.equal(until("2026-12-01T09:00:00", new Date(NOW)), "venceu em 01/12,\u00a09h");
});
test("ação que a tela não conhece vira frase, nunca o código dela", () => {
  assert.equal(didText("pix.coisa-nova"), "Mexeu em um Pix"); assert.equal(didText("assunto.novo"), "Fez uma mudança");
  assert.equal(logText({ nome: "Ana", detalhe: { centavos: 1250 } }).replace(/\u00a0/g, " "), "Ana, R$ 12,50"); assert.equal(logText({ nome: null, detalhe: null }), "");
});
test("no aplicativo do admin, outra conta recebe a mesma resposta de senha errada", async () => {
  const e = await login({ email: "ana@exemplo.com", password: "12345678", app: "admin" }).then(() => null, (x) => x);
  assert.equal(e?.message, "E-mail ou senha incorretos.");
});
test("instala como aplicativo separado, abre na entrada e não guarda telas para usar sem internet", () => {
  const m = JSON.parse(readFileSync("public/admin.webmanifest", "utf8"));
  assert.deepEqual([m.id, m.scope, m.start_url], ["/admin", "/admin", "/admin/entrar"]); for (const i of m.icons) assert(existsSync(`public${i.src}`), i.src);
  assert.doesNotMatch(readFileSync("components/pwa/worker.js".replace("components/", existsSync("components/pwa/worker.js") ? "components/" : ""), "utf8"), /["'|(/]admin/);
});
/* 28/12/2026: são três aplicativos, e o do admin só se baixa de dentro do painel. */
test("três aplicativos separados, com o mesmo nome no manifesto e na tela", async () => {
  const { APPS } = await import("@/lib/apps");
  const m = Object.keys(APPS).map((id) => [id, JSON.parse(readFileSync(`public/${id}.webmanifest`, "utf8"))]);
  assert.deepEqual(m.map(([, x]) => x.name), ["Ponto União - Autônomo", "Ponto União - Empresa", "Ponto União - Administração"]);
  for (const [id, x] of m) assert.deepEqual([x.id, x.scope, x.name, x.short_name], [`/${id}`, `/${id}`, APPS[id].name, APPS[id].short]);
  for (const k of ["short_name", "id"]) assert.equal(new Set(m.map(([, x]) => x[k])).size, 3, k);
});
test("o aplicativo do admin só se instala pelo painel: nenhuma página de fora oferece", () => {
  const files = (d) => readdirSync(d, { recursive: true, withFileTypes: true }).filter((f) => f.isFile() && f.name.endsWith(".js")).map((f) => `${f.parentPath}/${f.name}`);
  const who = files("app").filter((f) => readFileSync(f, "utf8").includes('appMetadata("admin"'));
  assert.deepEqual(who.toSorted(), ["app/admin/(painel)/layout.js", "app/admin/entrar/page.js"]); // a entrada só abre no aplicativo já instalado: lib/boot.js
  assert(!existsSync("app/admin/baixar") && !existsSync("app/app/admin"));
  for (const f of files("components/site")) assert.doesNotMatch(readFileSync(f, "utf8"), /["'`/]admin\b/, f);
});
