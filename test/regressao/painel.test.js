/** Contas e prazos do painel da equipe. Cada um já saiu errado ou mexe em dinheiro. */
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { registerHooks } from "node:module";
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
const { deadline, maskKey, missionMoney, toMoney } = await import("@/lib/equipe/say");
const { fromField, ruleText, toField } = await import("@/lib/equipe/ruleText");
const { RULE, RULE_LIST, ruleError } = await import("@/lib/ruleList");
const { FIRST_RULES } = await import("@/lib/rules");

test("o valor digitado em reais é lido como a pessoa escreve", () => {
  for (const [texto, valor] of [["1.250,50", 1250.5], ["1.000", 1000], ["480", 480], ["480,5", 480.5], ["R$ 72,00", 72], ["12.50", 12.5]]) assert.equal(toMoney(texto), valor, texto);
  for (const texto of ["", "abc", "1,2,3", "-50", "1.00.0"]) assert.equal(toMoney(texto), null, texto);
});
test("antecipação pedida na véspera do Natal vence no próximo dia de banco", () => {
  const p = deadline({ pedidoEm: "2026-12-24T10:00" }, "2026-12-26T09:00");
  assert.deepEqual([p.until, p.late], ["2026-12-28T22:00", false]);
  assert.equal(deadline({ pedidoEm: "2026-12-24T10:00" }, "2026-12-28T22:01").late, true);
});
test("o prazo gravado no pedido vale mais que a conta de agora", () => {
  assert.equal(deadline({ pedidoEm: "2026-12-21T10:00", ate: "2026-12-24T18:00" }, "2026-12-22T10:00").until, "2026-12-24T18:00");
});
test("lugar vazio e hora não confirmada ficam reservados; só a hora confirmada vira ganho", () => {
  const m = { rate: 20, hours: 4, seats: 3, taxa: 10, fechada: false, cancelada: false, pessoas: [{ status: "finalizada", ok: true }, { status: "finalizada", ok: false }] };
  assert.deepEqual(missionMoney(m), { each: 80, cost: 264, held: 176, heldFee: 16, paid: 80, fee: 8 });
  assert.equal(missionMoney({ ...m, cancelada: true, pessoas: [] }).held, 0);
});
test("falta e entrada negada não seguram dinheiro da empresa", () => {
  const pessoas = [{ status: "falta", ok: false }, { status: "barrada", ok: false }];
  assert.equal(missionMoney({ rate: 20, hours: 4, seats: 2, taxa: 10, pessoas }).held, 0);
});
test("a chave Pix aparece escondida em todos os tipos", () => {
  for (const [tipo, chave] of [["cpf", "529.982.247-25"], ["email", "marina@exemplo.com"], ["celular", "(51) 98888-7777"], ["aleatoria", "123e4567-e89b-12d3-a456-426614174000"]]) assert.ok(!maskKey({ tipo, chave }).includes(chave) && maskKey({ tipo, chave }).includes("•"), tipo);
  assert.equal(maskKey(null), "Sem chave");
});
test("toda regra vai para o campo e volta com o mesmo valor", () => {
  for (const r of RULE_LIST) { const v = FIRST_RULES[r.id]; assert.deepEqual(fromField(r, toField(r, v)), v, r.id); assert.ok(ruleText(r.id, v), r.id); }
});
// Os valores prontos de recarga saíam como um número só, e a tela guardaria NaN.
test("regra em lista: cada valor é lido, e lista vazia, repetida ou com texto é recusada", () => {
  assert.equal(toField(RULE.TOPUP, [200, 1000]), "200; 1.000");
  for (const texto of ["200; 1.000", "R$ 200; R$ 1.000", "200 1000", "200;1.000,00;"]) assert.deepEqual(fromField(RULE.TOPUP, texto), [200, 1000], texto);
  const listas = RULE_LIST.filter((r) => r.list); assert.ok(listas.length >= 9);
  for (const r of listas) {
    const campo = toField(r, FIRST_RULES[r.id]), erro = (texto) => ruleError(r.id, fromField(r, texto)), [primeiro, ...resto] = campo.split("; ");
    assert.equal(erro(campo), "", r.id);
    for (const texto of ["", " ; ", "abc", [...resto, "dez"].join("; ")]) assert.ok(erro(texto), `${r.id}: "${texto}"`);
    // Na suspensão, a ordem é a da falta: a segunda pode ter os mesmos dias da primeira.
    if (r.id !== "PAUSE_DAYS") assert.match(erro([primeiro, primeiro, ...resto.slice(1)].join("; ")), /sem repetir/, r.id);
  }
});
test("campo de regra apagado não vira zero", () => {
  assert.ok(Number.isNaN(fromField(RULE.COMPANY_FEE, "")));
  assert.ok(Number.isNaN(fromField(RULE.TOPUP_MIN, "")));
});
const T = await import("@/lib/equipe/texts");
const conhecidas = T.keysOf(FIRST_RULES, true).map((k) => k.id);
test("chave errada, com acento, maiúscula ou sem fechar é acusada; a certa passa", () => {
  assert.deepEqual(T.wrongKeys("O Pix cai {repasse}. {antecipar}", conhecidas), []);
  for (const [texto, erro] of [["cai {repase}.", "{repase}"], ["{Repasse} vem", "{Repasse}"], ["{ taxa } por cima", "{ taxa }"], ["cancele {cancelar_ate", "{cancelar_ate"], ["fica repasse} aqui", "repasse}"], ["{cancelar_até}", "{cancelar_até}"], ["{}", "{}"]]) assert.deepEqual(T.wrongKeys(texto, conhecidas), [erro], texto);
  assert.equal(T.guess("{cancelar_até}", conhecidas), "cancelar_ate"); assert.equal(T.guess("{Repase}", conhecidas), "repasse"); assert.equal(T.guess("{xyzkwj}", conhecidas), "");
});
test("a chave da taxa não existe no texto que o autônomo lê", () => {
  assert.ok(!T.keysOf(FIRST_RULES).some((k) => k.id === "taxa")); assert.ok(conhecidas.includes("taxa"));
});
test("todo texto que veio no código usa só chaves que existem e volta igual do campo de escrever", () => {
  for (const t of T.TEXTS) assert.deepEqual(T.wrongKeys(T.FIRST_TEXTS[t.id], T.keysOf(FIRST_RULES, t.company).map((k) => k.id)), [], t.id);
  for (const t of T.TEXTS.filter((x) => x.law)) for (const s of T.partsOf(T.FIRST_TEXTS[t.id])) assert.deepEqual(T.fromBox(T.toBox(s.body)), s.body, `${t.id}: ${s.id}`);
});
test("rascunho aparece por cima, e descartar volta ao publicado", () => {
  const r = T.textsOf({ rascunhos: { "termos:conta": { title: "Conta", body: ["Novo"] } } });
  assert.deepEqual([r.termos.sections.find((s) => s.id === "conta").body, r.rascunho], [["Novo"], ["termos:conta"]]);
  assert.deepEqual(T.textsOf({ rascunhos: {} }).termos.sections, T.FIRST_TEXTS.termos.sections);
});

const { canMark, certified, checkClass, classState } = await import("@/lib/equipe/classes");
const { isOwnCpf } = await import("@/lib/equipe/pixKey");
const { fraudLocks, NO_REASON, reasonReady, reasonText, REFUSALS } = await import("@/lib/equipe/refusal");
const { addDays, today } = await import("@/lib/missions");
const turma = { name: "Curso de caixa", place: "Rua Exemplo, 1", date: addDays(today(), 3), start: 9, hours: 3, seats: 2, people: [], canceled: false };

test("os motivos de recusa são os mesmos da API, com o mesmo texto", async (t) => {
  const arquivo = new URL("../Ponto-Uniao--API/src/config/conteudo/recusas.js", RAIZ);
  if (!existsSync(fileURLToPath(arquivo))) return t.skip("sem a API ao lado");
  const { RECUSAS } = await import(arquivo);
  assert.deepEqual(Object.entries(REFUSALS).flatMap(([grupo, l]) => l.map((r) => [grupo, r.id, r.name, r.text])), RECUSAS.map((r) => [r.grupo, r.id, r.nome, r.texto]));
});
test("suspeita pede nota e confirmação, e a pessoa nunca lê a nota nem a palavra fraude", () => {
  const bad = { ...NO_REASON, id: "suspeita", more: "vazou", note: "As datas não batem." };
  assert.equal(reasonReady("fraude", bad), false);
  assert.equal(reasonReady("fraude", { ...bad, sure: true, note: "curta" }), false);
  assert.equal(reasonReady("fraude", { ...bad, sure: true }), true);
  assert.doesNotMatch(reasonText("fraude", bad), /fraude|datas|vazou/i);
  assert.equal(reasonReady("envio", bad), false, "motivo de um grupo não serve no outro");
  assert.deepEqual([fraudLocks({}), fraudLocks({ FRAUD_BLOCKS_ACCOUNT: false })], [true, false]);
});
test("turma: não abre no passado, sem hora nem sem lugar", () => {
  assert.equal(checkClass(turma), "");
  assert.equal(checkClass({ ...turma, seats: 1, people: [{}, {}, {}] }), "", "reduzir lugares não tira ninguém");
  for (const [mudanca] of [[{ date: addDays(today(), -1) }, 0], [{ date: "" }, 0], [{ hours: 0 }, 0], [{ seats: 1.5 }, 0], [{ seats: NaN }, 0]]) assert.notEqual(checkClass({ ...turma, ...mudanca }), "", JSON.stringify(mudanca));
});
test("turma: a chamada só abre quando ela começa, e nunca na cancelada", () => {
  assert.deepEqual([canMark(turma), canMark({ ...turma, date: today(), start: 0 }), canMark({ ...turma, date: today(), start: 0, canceled: true }), canMark({ ...turma, date: "" })], [false, true, false, false]);
  const gente = [{ id: "a", stage: null }, { id: "b", stage: "concluiu" }];
  assert.equal(classState({ ...turma, date: today(), start: 0, people: gente }).id, "marcar");
  assert.equal(classState({ ...turma, people: gente }).tag[1], "Esgotado");
  assert.deepEqual(certified(gente, { a: "concluiu", b: null }), { on: 1, off: 1 });
});
test("chave Pix de CPF precisa ser o da conta", () => {
  assert.equal(isOwnCpf("529.982.247-25", "•••.982.247-••"), true);
  assert.equal(isOwnCpf("11144477735", "•••.982.247-••"), false);
});

const { textsOf: textos, toCheck, FIRST_TEXTS } = await import("@/lib/equipe/texts");
test("regra trocada só aponta o texto que a equipe reescreveu com o número à mão", () => {
  const depois = { ...FIRST_RULES, CANCEL_UNTIL: FIRST_RULES.CANCEL_UNTIL + 5 }, igual = textos();
  assert.deepEqual(toCheck(igual, FIRST_RULES, depois), [], "o texto com a chave se atualiza sozinho");
  const semChave = JSON.parse(JSON.stringify(FIRST_TEXTS.trabalhar).replaceAll("{cancelar_ate}", "12 horas antes"));
  const mudado = textos({ trabalhar: semChave });
  assert.deepEqual(toCheck(mudado, FIRST_RULES, depois).map((t) => t.id), ["trabalhar"]);
  assert.deepEqual(toCheck(mudado, FIRST_RULES, FIRST_RULES), [], "regra igual não pede nada");
});

const { bookingsOf } = await import("@/lib/equipe/say");
test("reservas de uma pessoa: da mais próxima à mais distante, com quem já está dentro marcado, sem as que acabaram", () => {
  const m = (id, dias, status, mais) => ({ id, date: addDays(today(), dias), start: 0, hours: 24, pessoas: [{ id: "a", status }, { id: "b", status: "reservada" }], ...mais });
  const r = bookingsOf([m("longe", 5, "reservada"), m("perto", 1, "confirmada"), m("agora", 0, "presente"), m("velha", -3, "confirmada"), m("caiu", 2, "reservada", { cancelada: true }), m("faltou", 1, "falta")], "a");
  assert.deepEqual(r.map((x) => [x.id, x.dentro]), [["agora", true], ["perto", false], ["longe", false]]);
});
