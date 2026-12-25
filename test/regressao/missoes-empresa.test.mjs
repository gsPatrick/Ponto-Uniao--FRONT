/** Erros já corrigidos nas missões da empresa: taxa, saldo, regra da missão e texto de aviso. */
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { registerHooks } from "node:module";
import { beforeEach, test } from "node:test";
import { fileURLToPath } from "node:url";

const RAIZ = new URL("../../", import.meta.url);
/** "@/lib/x" vira o arquivo do projeto, como no Next. */
registerHooks({ resolve(nome, contexto, seguir) {
  if (contexto.parentURL?.includes("/node_modules/") || (!nome.startsWith("@/") && !nome.startsWith("."))) return seguir(nome, contexto);
  const base = nome.startsWith("@/") ? new URL(nome.slice(2), RAIZ) : new URL(nome, contexto.parentURL);
  const achado = ["", ".js", "/index.js"].map((fim) => new URL(base.href + fim)).find((u) => /\.\w+$/.test(u.pathname) && existsSync(fileURLToPath(u)));
  return achado ? { url: achado.href, format: "module", shortCircuit: true } : seguir(nome, contexto);
} });
/* Um navegador de mentira, só com o que a demonstração usa. */
const guardado = new Map();
globalThis.localStorage = { getItem: (k) => guardado.get(k) ?? null, setItem: (k, v) => guardado.set(k, String(v)), removeItem: (k) => guardado.delete(k) };
globalThis.window = Object.assign(new EventTarget(), { localStorage: globalThis.localStorage });
const loja = await import("@/services/missions");
const { publishRules, resetRules, rulesNow } = await import("@/services/rules");
const { monthCost, missionCost } = await import("@/lib/company");
const { addDays, today, workedHours } = await import("@/lib/missions");
const { suggestBonus } = await import("@/lib/holidays");
const { withFee } = await import("@/lib/fee");

beforeEach(() => { resetRules(); loja.emptyCompany(); loja.editCompany(() => ({ wallet: { Centro: 1000 }, moves: [] })); });
const saldo = () => loja.getSnapshot().company.wallet.Centro;
const missao = (id) => loja.getSnapshot().missions.find((m) => m.id === id);
const publicar = async (mais = {}) => (await loja.publish({ roleId: "caixa", unit: "Centro", days: [addDays(today(), 2)], start: 8, hours: 1.5, seats: 3, prepaid: true, ...mais }))[0];
const centavos = (v) => Math.round(v * 100);

// 25/12/2026: a loja pagava a taxa ao publicar, e a devolução saía sem ela. O saldo encolhia a cada cancelamento.
test("publicar, mudar os lugares, registrar falta, desfazer e cancelar devolvem a taxa inteira", async () => {
  await publishRules({ values: { COMPANY_FEE: 12.35 }, reason: "centavos quebrados" });
  const id = await publicar(); assert.equal(centavos(saldo()), 100_000 - 3 * centavos(withFee(30, 12.35)));
  await loja.editDetails(id, { seats: 4, notes: "" }); await loja.editDetails(id, { seats: 2, notes: "" });
  loja.editData((x) => ({ missions: x.missions.map((m) => (m.id === id ? { ...m, people: [{ id: "p1", name: "Ana", status: "confirmada" }] } : m)) }));
  loja.markAbsent(id, "p1"); assert.equal(centavos(saldo()), 100_000 - centavos(withFee(30, 12.35)));
  loja.undoAbsent(id, "p1"); assert.equal(centavos(saldo()), 100_000 - 2 * centavos(withFee(30, 12.35)));
  loja.markAbsent(id, "p1"); // o lugar de quem faltou já voltou: cancelar não devolve duas vezes
  loja.cancelMission(id); assert.equal(centavos(saldo()), 100_000);
});
// 25/12/2026: o custo da missão e o gasto do mês mostravam só o valor das pessoas, menos do que saiu do saldo.
test("o custo na tela e o gasto do mês são o que saiu do saldo", async () => {
  const id = await publicar(); assert.equal(centavos(missionCost(missao(id))), 100_000 - centavos(saldo()));
  loja.editData((s) => ({ missions: s.missions.map((m) => (m.id === id ? { ...m, date: today(), start: 23.9, people: [{ id: "p1", name: "Ana", status: "confirmada" }] } : m)) }));
  assert.equal(monthCost([missao(id)], today()).booked, 33);
});
// 25/12/2026: a regra nova mudava a taxa, a tolerância e a abertura das missões que já estavam publicadas.
test("a missão publicada na regra X segue a X, e a próxima da mesma loja segue a Y", async () => {
  const velha = await publicar({ days: [addDays(today(), 8)] });
  await publishRules({ values: { COMPANY_FEE: 20, BOOK_AHEAD: 9, TOLERANCE: 0.5, EXTRA_MAX: 4 }, reason: "teste" });
  const nova = await publicar({ days: [addDays(today(), 8)], start: 14 }), [x, y] = [missao(velha), missao(nova)];
  assert.deepEqual([x.ruleVersion, x.taxa, x.opensOn, x.rules.EXTRA_MAX], [1, 10, addDays(today(), 3), 2]);
  assert.deepEqual([y.ruleVersion, y.taxa, y.opensOn, y.rules.EXTRA_MAX], [2, 20, addDays(today(), -1), 4]);
  const cedo = (m) => workedHours(m, { in: m.start, out: m.start + 1.1 }); assert.deepEqual([cedo(x), cedo(y)], [1.1, 1.5]);
  const antes = saldo(); await loja.editDetails(velha, { seats: 4, notes: "" }); assert.equal(centavos(antes - saldo()), 3300, "o lugar a mais usa a taxa da missão");
});
// 25/12/2026: aumentar os lugares não conferia o saldo na demonstração, e a unidade ficava com saldo negativo. A API sempre recusou.
test("sem saldo para mais lugares, a loja lê o motivo e nada muda; com o valor exato, aumenta", async () => {
  const id = await publicar({ seats: 1 }), antes = missao(id), semSaldo = { code: "saldo-insuficiente", status: 422, message: "O saldo desta unidade não cobre a missão." };
  loja.editCompany(() => ({ wallet: { Centro: 98.99 }, moves: [] }));
  await assert.rejects(loja.editDetails(id, { seats: 4, notes: "Outro recado" }), semSaldo);
  assert.equal(saldo(), 98.99); assert.deepEqual(missao(id), antes); assert.equal(loja.getSnapshot().company.moves.length, 0);
  await loja.editDetails(id, { seats: 3, notes: "" }); assert.equal(centavos(saldo()), 9899 - 2 * 3300);
  loja.editCompany(() => ({ wallet: { Centro: 99 }, moves: [] })); await loja.editDetails(id, { seats: 6, notes: "" }); assert.equal(saldo(), 0);
  await loja.editDetails(id, { seats: 6, notes: "Só o recado" }); assert.equal(missao(id).notes, "Só o recado");
  await loja.editDetails(id, { seats: 5, notes: "" }); assert.equal(centavos(saldo()), 3300, "diminuir devolve, mesmo sem saldo");
});
// 25/12/2026: quem paga por fatura não tem saldo guardado, e continua podendo aumentar.
test("missão que vai para a fatura aumenta os lugares sem depender do saldo", async () => {
  const id = await publicar({ seats: 1, prepaid: false }); loja.editCompany(() => ({ wallet: { Centro: 0 }, moves: [] }));
  await loja.editDetails(id, { seats: 3, notes: "" }); assert.equal(missao(id).seats, 3); assert.equal(saldo(), 0);
});
// 25/12/2026: com a regra trocada entre a tela e o toque, a loja pagava um valor que não viu.
test("se a regra troca antes do toque em Publicar, nada é cobrado e a loja confere o novo valor", async () => {
  const { version } = rulesNow(); await publishRules({ values: { COMPANY_FEE: 20 }, reason: "teste" });
  await assert.rejects(publicar({ total: 99, ruleVersion: version }), (e) => e.code === "regra-mudou" && e.status === 409 && e.total === 108);
  assert.equal(saldo(), 1000); assert.ok(await publicar({ total: 108, ruleVersion: rulesNow().version }));
});
// 25/12/2026: na demonstração, pessoas ocupavam os lugares de uma missão que ainda não tinha aberto.
test("ninguém ocupa o lugar de uma missão que ainda não abriu", async (t) => {
  const id = await publicar({ days: [addDays(today(), 12)] });
  t.mock.timers.enable({ apis: ["setTimeout"] }); loja.simulateArrivals(id); t.mock.timers.tick(60_000);
  assert.equal(missao(id).people.length, 0);
});
// 25/12/2026: a sugestão de adicional saía de uma posição fixa da lista. Com menos opções, o feriado mostrava "+undefined%".
test("o adicional sugerido é sempre um dos que a loja pode escolher, mesmo depois da troca", async () => {
  const natal = () => suggestBonus(["2026-12-25"], 8, 4)?.value, domingo = () => suggestBonus(["2026-12-27"], 8, 4)?.value;
  assert.deepEqual([natal(), domingo()], [50, 20]);
  await publishRules({ values: { BONUS: [0, 5, 10, 20, 50] }, reason: "teste" }); assert.deepEqual([natal(), domingo()], [50, 20]);
  localStorage.setItem("ponto.regras", "[]"); resetRules(); const { applyRules } = await import("@/lib/rules");
  applyRules({ BONUS: [0, 10, 20] }); assert.deepEqual([natal(), domingo()], [20, 20]); applyRules({ BONUS: [0] }); assert.equal(natal(), undefined); applyRules({});
});
const pessoaDe = (id, quem = "p1") => missao(id).people.find((p) => p.id === quem);
const comGente = (id, people, mais = {}) => loja.editData((s) => ({ missions: s.missions.map((m) => (m.id === id ? { ...m, people, ...mais } : m)) }));
const H = 36e5;
// 25/12/2026: a loja podia desfazer uma falta a qualquer tempo. O dono decidiu 48 horas, pela regra de quando a pessoa reservou.
test("a loja desfaz a falta em até 48 horas; depois só a equipe, e o saldo é cobrado uma vez", async (t) => {
  const id = await publicar(); comGente(id, [{ id: "p1", name: "Ana", status: "confirmada", ruleVersion: 1 }]);
  await publishRules({ values: { UNDO_ABSENCE: 6 }, reason: "teste" });
  t.mock.timers.enable({ apis: ["Date"], now: Date.now() }); const cheio = saldo();
  loja.markAbsent(id, "p1"); assert.equal(Date.parse(pessoaDe(id).undoUntil) - Date.now(), 48 * H, "a regra é a da reserva, e não a de hoje");
  t.mock.timers.tick(48 * H); loja.undoAbsent(id, "p1"); assert.deepEqual([pessoaDe(id).status, pessoaDe(id).undoUntil, saldo()], ["confirmada", undefined, cheio]);
  loja.markAbsent(id, "p1"); t.mock.timers.tick(48 * H + 1);
  assert.throws(() => loja.undoAbsent(id, "p1"), (e) => e.code === "prazo-desfazer" && /Fale com o suporte/.test(e.message)); assert.equal(pessoaDe(id).status, "falta");
  loja.teamUndoAbsent(id, "p1", "A loja marcou a pessoa errada"); assert.deepEqual([pessoaDe(id).status, saldo()], ["confirmada", cheio]);
  assert.match(loja.getSnapshot().events[0].text, /pessoa errada\.$/);
});
// 25/12/2026: com duas faltas, desfazer a primeira deixava a segunda com as 72 horas de quem faltou duas vezes.
test("desfazer a primeira de duas faltas encurta a suspensão da segunda e diz quais reservas caíram", async () => {
  const eu = [{ id: loja.ME, name: "Marina", status: "confirmada", ruleVersion: 1 }];
  const [a, b, c] = [await publicar(), await publicar({ start: 11 }), await publicar({ start: 15 })]; for (const id of [a, b, c]) comGente(id, eu);
  comGente(a, eu, { date: today(), start: 0 }); comGente(b, eu, { date: today(), start: 0 });
  loja.markAbsent(a, loja.ME); loja.markAbsent(b, loja.ME); const horas = () => Math.round((Date.parse(loja.getSnapshot().pause.endsAt) - Date.now()) / H);
  assert.equal(horas(), 72); loja.undoAbsent(a, loja.ME); assert.deepEqual([horas(), loja.getSnapshot().pause.mission], [24, b]);
  const aviso = loja.getSnapshot().events[0].text; assert.match(aviso, /Outra suspensão vale até/); assert.match(aviso, /Esta reserva caiu com a falta: Operador de caixa/); assert.doesNotMatch(aviso, /reservar de novo/);
  assert.equal(missao(c).people.length, 0, "a reserva não volta sozinha"); loja.undoAbsent(b, loja.ME); assert.equal(loja.getSnapshot().pause, null);
});
// 25/12/2026: a loja pedia mais tempo a quem já tinha outra missão em seguida, e a pessoa podia aceitar as duas.
test("hora extra que bate com outra missão: a loja lê só o aviso neutro, e a pessoa não consegue aceitar", async () => {
  const gente = (id, status) => [{ id, name: "Ana", status }];
  const [a, b] = [await publicar({ start: 8, hours: 4 }), await publicar({ start: 13, hours: 4 })]; comGente(a, gente("p1", "presente")); comGente(b, gente("p1", "confirmada"));
  assert.throws(() => loja.offerExtra(a, "p1", 1.5), { code: "sem-disponibilidade", message: "A pessoa não tem disponibilidade neste horário." }); assert.equal(pessoaDe(a).extra, undefined);
  loja.offerExtra(a, "p1", 1); assert.equal(pessoaDe(a).extra.stage, "pedida", "encostar não é bater");
  comGente(a, [{ ...gente(loja.ME, "presente")[0], extra: { hours: 2, stage: "pedida" } }]); comGente(b, gente(loja.ME, "reservada")); const antes = saldo();
  assert.throws(() => loja.answerExtra(a, true), (e) => e.code === "horario-ocupado"); assert.deepEqual([pessoaDe(a, loja.ME).extra.stage, saldo()], ["pedida", antes]);
  loja.answerExtra(a, false); assert.equal(pessoaDe(a, loja.ME).extra.stage, "recusada");
});
// 25/12/2026: a loja ainda podia pedir hora extra em cima de um curso presencial da pessoa.
test("hora extra em cima de um curso presencial: a loja lê a mesma recusa, sem saber que é um curso", async () => {
  const { workerStore } = await import("@/services/settings"), id = await publicar({ start: 8, hours: 4 }), { date } = missao(id);
  comGente(id, [{ id: loja.ME, name: "Marina", status: "presente" }]); workerStore.save({ turmas: [{ id: "t", name: "Padaria", date, start: 13, hours: 2, people: [{ id: loja.ME, name: "Marina", stage: null }] }] });
  const { meIn } = await import("@/lib/classes"); assert.ok(meIn(workerStore.get().turmas[0]), "a pessoa está inscrita");
  assert.throws(() => loja.offerExtra(id, loja.ME, 1.5), { code: "sem-disponibilidade", message: "A pessoa não tem disponibilidade neste horário." });
  workerStore.save({ turmas: [] }); loja.offerExtra(id, loja.ME, 1.5); assert.equal(pessoaDe(id, loja.ME).extra.stage, "pedida");
});
