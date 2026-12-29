/**
 * Turmas presenciais e a inscrição da pessoa. Na demonstração, ficam em settings.turmas, e as duas áreas leem o mesmo lugar.
 * null quer dizer os exemplos. Com a API, ela confere tudo de novo e responde com os mesmos códigos.
 */
import { LIVE } from "@/lib/api";
import { classAt, canLeave, leftIn, meIn, saysClass, started } from "@/lib/classes";
import { kept } from "@/lib/lessonsKept";
import { APP_PART, local, wayOf } from "@/lib/training";
import { configNow } from "@/services/config";
import { addDays, parse, role, time, today } from "@/lib/missions";
import { clashOf } from "@/lib/worker";
import { link } from "@/services/live/ligar";
import { keep } from "@/services/money";
import { editData, getSnapshot, ME } from "@/services/missions";
import { needPart } from "@/services/parts";
import { rulesNow, rulesOf } from "@/services/rules";
import { workerStore } from "@/services/settings";

const refuse = (code, message, status) => Object.assign(new Error(message), { code, status });
const others = (n) => Array.from({ length: n }, (_, i) => ({ id: `t${i}`, name: `Pessoa ${i + 1}`, stage: null, on: today() }));
const next = (weekday) => addDays(today(), ((weekday - parse(today()).getDay() + 7) % 7) || 7);
const base = { how: "Leve um documento com foto.", when: "", canceled: false, reason: "", changedAt: "" };
const START = () => [
  { ...base, id: "turma-caixa", name: "Operador de caixa", curso: "caixa", text: "Abertura, troco, cancelamento e fechamento, em um caixa de treino.", date: next(6), start: 9, hours: 3, place: "Rua Exemplo, 100, Centro", seats: 12, people: others(7) },
  { ...base, id: "turma-acougue", name: "Açougue", curso: "acougue", text: "Higiene, uso da faca e cuidado com o frio, com prática.", date: next(1), start: 14, hours: 3, place: "Avenida Exemplo, 500, Vila Nova", seats: 8, people: others(7) },
];
/** Fora da tela: a lista de agora. Na tela, classesOf(settings). */
let start = null, day = "";
export function classesOf(settings) {
  if (settings.turmas || LIVE) return settings.turmas || []; // com a API, nunca os exemplos
  if (day !== today()) { day = today(); start = START(); }
  return start;
}
export const classesNow = () => classesOf(workerStore.get());
const put = (id, change) => { const list = classesNow(); keep({ turmas: list.map((t) => (t.id === id ? { ...t, ...change(t) } : t)) }); };
const find = (id) => { const t = classesNow().find((x) => x.id === id); if (!t) throw refuse("nao-existe", "Não encontramos esta turma.", 404); return t; };
const until = (me) => rulesOf(me.ruleVersion).CLASS_CANCEL_UNTIL;

function joinClassNow(id) {
  const t = find(id);
  if (meIn(t)) return;
  needPart(rulesNow().values.CLASSES);
  if (workerStore.get().verificacao && !rulesNow().values.CHECKING_JOINS_CLASS) throw refuse("conta-em-verificacao", "Sua conta está em verificação. Por enquanto não dá para se inscrever. Se precisar, fale com o suporte.", 422);
  if (t.canceled) throw refuse("turma-cancelada", "Esta turma foi cancelada.", 422);
  if (!t.date) throw refuse("turma-sem-data", "Esta turma ainda não tem dia marcado.", 422);
  if (started(t)) throw refuse("turma-comecou", "Esta turma já começou.", 422);
  if (!leftIn(t)) throw refuse("turma-lotada", "Os lugares desta turma acabaram.", 409);
  const m = clashOf(t, getSnapshot().missions), other = classAt(t, classesNow());
  if (m) throw refuse("horario-ocupado", `Você já tem uma missão neste horário: ${role(m.role).name}, ${time(m)}.`, 422);
  if (other) throw refuse("horario-de-turma", `Você já tem uma turma neste horário: ${saysClass(other)}.`, 422);
  put(id, () => ({ people: [...t.people, { id: ME, name: getSnapshot().worker.name, stage: null, on: today(), at: new Date().toISOString(), ruleVersion: rulesNow().version }] }));
}
function leaveClassNow(id) {
  const t = find(id), me = meIn(t);
  if (!me) return;
  if (started(t) || me.stage) throw refuse("turma-comecou", "A turma já começou, então não dá mais para cancelar.", 422);
  if (!canLeave(t, me, until(me))) throw refuse("prazo", "O prazo para cancelar terminou. Se não puder ir, fale com o suporte.", 422);
  put(id, () => ({ people: t.people.filter((p) => p.id !== ME) }));
}
export const joinClass = link("joinClass", joinClassNow);
export const leaveClass = link("leaveClass", leaveClassNow);
/** A conta parou: os lugares das turmas que ainda não começaram ficam livres, sem olhar o prazo. Reativar não devolve. */
export function leaveAllClasses() {
  if (LIVE) return; // a API já libera os lugares
  const list = workerStore.get().turmas, mine = (t) => t.date && !t.canceled && !started(t) && meIn(t) && !meIn(t).stage;
  if (list?.some(mine)) keep({ turmas: list.map((t) => (mine(t) ? { ...t, people: t.people.filter((p) => p.id !== ME) } : t)) });
}

/* Lado da equipe. */
/** Cria ou troca uma turma. Mudou de dia ou de horário: quem já entrou pode sair até o começo. */
export function putClass(made) {
  const old = classesNow().find((t) => t.id === made.id);
  if (!old) return keep({ turmas: [...classesNow(), { ...base, people: [], ...made }] });
  const moved = ["date", "start", "hours"].some((k) => k in made && made[k] !== old[k]);
  put(old.id, () => ({ ...made, ...(moved && { changedAt: new Date().toISOString() }) }));
}
/** marks: { [pessoa]: "presente" | "concluiu" | "faltou" | null }. Concluir abre o curso no perfil; desmarcar tira só o que esta turma abriu. */
export function markClass(id, marks) {
  const t = find(id), me = meIn(t), was = me?.stage === "concluiu", is = !!me && (ME in marks ? marks[ME] : me.stage) === "concluiu";
  const has = getSnapshot().worker.trainings.includes(t.curso), gave = is && !was ? !!t.curso && !has : is && me.gave;
  put(id, () => ({ people: t.people.map((p) => ({ ...p, ...(p.id in marks && { stage: marks[p.id] }), ...(p.id === ME && { gave }) })) }));
  if (is === was || !t.curso) return;
  const other = classesNow().some((x) => x.id !== id && x.curso === t.curso && meIn(x)?.stage === "concluiu");
  const waits = wayOf(configNow().apoio.cursos.find((c) => c.id === t.curso)) === "ambos" && !kept()[t.curso]?.includes(APP_PART);
  if (is && !has && !waits) editData((s) => ({ worker: { ...s.worker, trainings: [...s.worker.trainings, t.curso] } }));
  if (was && me.gave && !other) editData((s) => ({ worker: { ...s.worker, trainings: s.worker.trainings.filter((x) => x !== t.curso) } }));
}
local.classDone = (id) => classesNow().some((x) => x.curso === id && meIn(x)?.stage === "concluiu");
/** O curso veio de uma turma presencial? */
export const doneInClass = (settings, id) => (settings.turmas || []).some((t) => t.curso === id && meIn(t)?.stage === "concluiu");

/* Situações de exemplo, para Simular: "vazio", "muitas", "minhas" ou "" para voltar aos exemplos. */
const MANY = ["Padaria", "Estoque", "Atendimento", "Limpeza", "Hortifrúti", "Segurança na loja"];
const mine = (more) => ({ id: ME, name: "Você", stage: null, on: addDays(today(), -9), at: "", ruleVersion: 1, ...more });
const CASES = {
  vazio: () => [],
  muitas: () => Array.from({ length: 14 }, (_, i) => ({ ...base, id: `turma-${i}`, name: MANY[i % MANY.length], curso: "", text: "Aula com prática, em turma pequena.", date: i === 13 ? "" : addDays(today(), 3 + i), when: i === 13 ? "Todo sábado, das 9h às 12h" : "", start: 9, hours: 3, place: `Rua Exemplo, ${100 + i}, Centro`, seats: 10, people: others([3, 10, 9][i % 3]) })),
  minhas: () => {
    const [a, b] = START(), t = (id, name, more) => ({ ...a, id, name, curso: "", text: "Aula com prática, em turma pequena.", people: [...others(4), mine()], ...more });
    return [t("m1", "Operador de caixa", { date: addDays(today(), 4) }), t("m2", "Estoque", { date: addDays(today(), 1), start: 0, hours: 1 }), t("m3", "Padaria", { date: addDays(today(), 6), canceled: true, reason: "O instrutor não pode ir neste dia." }),
      t("m4", "Limpeza", { date: addDays(today(), -3), people: [mine({ stage: "concluiu" })] }), t("m5", "Atendimento", { date: addDays(today(), -5), people: [mine({ stage: "faltou" })] }), t("m6", "Hortifrúti", { date: addDays(today(), -1), people: [mine()] }), { ...b, people: others(b.seats) }];
  },
};
export const classCase = (s) => s.turmasCaso || "";
export const demoClasses = (kind) => keep({ turmas: CASES[kind]?.() ?? null, turmasCaso: kind });
