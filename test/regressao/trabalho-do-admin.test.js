/** 25/12/2026: missões, casos para decidir e turmas do admin. Cada decisão muda a lista, o Início e o registro juntos. */
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { ligarAparelho } from "../apoio/aparelho.js";

ligarAparelho();
const { homeOf } = await import("@/services/admin/home");
const m = await import("@/services/admin/missoes");
const cursos = await import("@/services/admin/cursos");
const { caseList, countText, daySummary, kindsOf, missionList, openIn, tabOf } = await import("@/lib/admin/missions");
const turma = await import("@/lib/admin/classes");
const { didText } = await import("@/lib/admin/log");
const { addDays, today } = await import("@/lib/missions");
const { adminStore } = await import("@/services/settings");
const { resetAdmin } = await import("@/services/admin/store");

const casa = () => homeOf(adminStore.get().volume), codigo = (c) => (e) => e.code === c, WHY = "Os registros mostram outro horário";
const volume = (v) => { adminStore.save({ volume: v }); resetAdmin(); }, livre = (a) => m.casosNow()[a].find((x) => !x.feito);
beforeEach(() => volume("muitos"));

test("as filas do Início são as listas, em todo volume", () => {
  for (const v of ["novo", "poucos", "comum", "muitos"]) {
    volume(v); const { filas } = casa(), all = m.casosNow();
    for (const k of ["horas", "negadas", "suspensoes"]) assert.equal(filas[k]?.quantos ?? 0, all[k].filter((x) => !x.feito).length, `${v} ${k}`);
    assert.equal(filas.turmas?.quantos ?? 0, cursos.cursosNow().filter((t) => turma.tabOf(t) === "marcar").length, `${v} turmas`);
    for (const x of m.missoesNow()) { assert(x.reservadas <= x.seats && x.chegaram <= x.seats && openIn(x) >= 0, x.id); assert.equal(m.peopleOf(x).length, x.reservadas, `${v} ${x.id}`); assert.doesNotMatch(countText(x), /undefined|NaN/); }
  }
});
test("decidir horas: os três caminhos, o limite do combinado e uma vez só", () => {
  const x = livre("horas"), antes = casa().filas.horas.quantos;
  assert.throws(() => m.decideHours(x.id, "pessoa", "curto"), codigo("dado-invalido"));
  assert.throws(() => m.decideHours(x.id, "outro", WHY, x.caso.from, x.caso.from));
  m.decideHours(x.id, "pessoa", WHY);
  assert.equal(casa().filas.horas?.quantos ?? 0, antes - 1); assert.equal(casa().acoes[0].acao, "horas.pessoa");
  assert.throws(() => m.decideHours(x.id, "loja", WHY), codigo("ja-decidido"));
  assert.equal(m.casosNow().horas.find((y) => y.id === x.id).motivo, WHY);
});
test("entrada negada que vira falta aparece em Faltas, e desfazer tira de lá", () => {
  const x = livre("negadas"), n = m.faltasNow().length;
  m.decideDenied(x.id, "falta", "A pessoa não mostrou que esteve na loja");
  const f = m.faltasNow().find((y) => y.mission.id === x.mission.id && y.conta === x.conta);
  assert.equal(m.faltasNow().length, n + 1); assert(f.suspensao, "suspende");
  m.undoAbsence(f.id, "A loja marcou a pessoa errada");
  assert.equal(m.faltasNow().length, n); assert.throws(() => m.undoAbsence(f.id, "A loja marcou a pessoa errada"));
});
test("aceitar a justificativa tira a falta; não aceitar mantém", () => {
  const [a, b] = m.casosNow().suspensoes.filter((x) => !x.feito), tem = (x) => m.faltasNow().some((f) => f.id === x.participacao);
  assert(tem(a) && tem(b)); m.decideExcuse(a.id, "aceitar", "Problema de saúde"); m.decideExcuse(b.id, "negar", "Faltou contar o que aconteceu");
  assert(!tem(a)); assert(tem(b));
});
test("a falta desfeita volta a contar como trabalho na ficha da missão", () => {
  const f = m.faltasNow().find((y) => m.missoesNow().some((x) => x.id === y.mission.id)), de = () => m.missoesNow().find((x) => x.id === f.mission.id), antes = de();
  m.undoAbsence(f.id, "A loja marcou a pessoa errada"); assert.equal(de().faltas, antes.faltas - 1); assert.equal(de().feitas, antes.feitas + 1);
});
test("busca de missão acha pela loja, sem acento e pelo nome da pessoa", () => {
  const all = m.missoesNow(), x = all.find((y) => m.peopleOf(y).length), tab = tabOf(x), acha = (query) => missionList(all, { tab, kind: "todas", query }, m.peopleOf).some((y) => y.id === x.id);
  assert(acha(x.empresa.nome.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase())); assert(acha(m.peopleOf(x)[0].nome)); assert(!acha("zzz nada"));
  assert(kindsOf(tab, all).every(([, name]) => name)); assert.equal(daySummary([]), "Tudo certo por aqui");
});
test("quem espera há mais tempo vem primeiro", () => {
  const l = caseList(m.casosNow(), false).map((x) => x.responderAte || x.desde); assert.deepEqual(l, [...l].sort());
});
test("turma: criar, mudar, marcar todo mundo e cancelar", () => {
  const d = { ...cursos.NEW(), name: "Turma de teste", place: "Rua das Flores, 100, Centro", date: addDays(today(), 5) }, n = cursos.cursosNow().length;
  cursos.saveClass(null, d); assert.equal(cursos.cursosNow().length, n + 1);
  const t = cursos.cursosNow().find((x) => x.name === "Turma de teste"); cursos.saveClass(t.id, { ...t, seats: 5 });
  assert.equal(cursos.cursosNow().find((x) => x.id === t.id).seats, 5);
  cursos.cancelClass(t.id, "O instrutor não pode ir neste dia"); assert.throws(() => cursos.cancelClass(t.id, "O instrutor não pode ir neste dia"));
  const w = cursos.cursosNow().find((x) => turma.tabOf(x) === "marcar"), q = casa().filas.turmas.quantos;
  cursos.markClass(w.id, Object.fromEntries(w.people.map((p) => [p.conta, "concluiu"])));
  assert.equal(casa().filas.turmas?.quantos ?? 0, q - 1); assert.throws(() => cursos.cancelClass(w.id, "O instrutor não pode ir neste dia"), "quem concluiu segura a turma");
});
test("o registro diz cada ação em palavras", () => { for (const a of ["horas.pessoa", "horas.loja", "horas.outro", "negada.certa", "negada.falta", "suspensao.aceitar", "suspensao.negar", "falta.desfazer.equipe", "turma.criar", "turma.editar", "turma.cancelar", "turma.marcar"]) assert(!didText(a).includes("."), a); });
