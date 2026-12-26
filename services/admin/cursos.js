/** Turmas presenciais: criar, mudar, cancelar e marcar quem veio. Rotas: /turmas. */
import { begun, classErrors, over, toMark } from "@/lib/admin/classes";
import { addDays, hoursUntil, iso, parse, today } from "@/lib/missions";
import { CLASS_SEATS } from "@/lib/rules";
import { personName, sample } from "@/services/admin/demo";
import { apply, fail, liveByMinute, record } from "@/services/admin/store";
import { link, linkRead } from "@/services/live/ligar";

const NONE = [], HOUR = 3600000, end = (t) => parse(t.date).getTime() + (t.start + t.hours) * HOUR;
const KINDS = [["Caixa na prática", "caixa", "Abertura, troco e fechamento, em um caixa de treino."], ["Açougue na prática", "acougue", "Higiene, uso da faca e cuidado com o frio."], ["Boas-vindas à loja", "", "Como se apresentar e o que esperar do primeiro dia."], ["Padaria na prática", "padaria", "Forno, balcão e validade dos produtos."]];
const LONG = "Boas práticas de atendimento, higiene e segurança na loja";
const team = (n, from, many, stage) => Array.from({ length: n }, (_, i) => ({ conta: `p${from + i * 3}`, name: personName(from + i * 3, many), stage: stage(i), marcadaEm: null }));
function make(id, i, date, seats, taken, many, stage = () => "inscrita", more) {
  const [name, curso, text] = KINDS[i % KINDS.length];
  return { id, name: many && i % 5 === 2 ? LONG : name, curso, text, place: many && i % 5 === 2 ? "Avenida Presidente Exemplo de Albuquerque, 12345, Bairro Novo Horizonte, ao lado do terminal" : ["Rua Exemplo, 100, Centro", "Avenida Exemplo, 500, Vila Nova"][i % 2], how: "Leve um documento com foto.", date, start: i % 2 ? 14 : 9, hours: 3, seats, canceled: false, reason: "", people: team(taken, i * 11 + 4, many, stage), ...more };
}
const PLAN = { novo: [0, 0, 0], poucos: [1, 0, 0], comum: [5, 4, 1], muitos: [60, 90, 12] };
let seen = "", kept;
function baseOf(s) {
  const key = `${s.volume}|${s.dia}|${s.em}`;
  if (seen === key) return kept;
  const many = s.volume === "muitos", [next, past, off] = PLAN[s.volume];
  // As que esperam a marca terminaram na hora em que a fila diz, ou pouco antes.
  const waits = sample("turmas", s.volume, s.em).map((x, i) => {
    const at = Date.parse(x.desde), day = iso(new Date(at)), k = x.nome.startsWith("Caixa") ? 0 : 1, t = make(x.id, k, day, many && i === 0 ? 500 : 12, many && i === 0 ? 480 : 9 - (i % 4), many, (n) => (many && i === 1 && n % 2 ? "concluiu" : "inscrita"));
    return end(t) <= at ? t : { ...t, date: addDays(day, -1) };
  });
  const list = [
    ...waits,
    ...Array.from({ length: next }, (_, i) => make(`turma-${i}`, i, addDays(today(), 2 + i * 2), 20, [7, 20, 0, 19, 12][i % 5], many)),
    ...Array.from({ length: past }, (_, i) => make(`feita-${i}`, i + 1, addDays(today(), -9 - i * 3), 12, 8 + (i % 4), many, (n) => (n % 6 === 4 ? "faltou" : n % 5 === 3 ? "presente" : "concluiu"))),
    ...Array.from({ length: off }, (_, i) => make(`fora-${i}`, i + 2, addDays(today(), 5 - i * 4), 20, 3, many, undefined, { canceled: true, reason: "O instrutor não pode ir neste dia" })),
  ];
  kept = list; seen = key; return list;
}
const withMarks = ({ marcas, ...t }) => (marcas ? { ...t, people: t.people.map((p) => (marcas[p.conta] ? { ...p, ...marcas[p.conta] } : p)) } : t);
/** Todas as turmas, com quem se inscreveu. nome e desde: o que a fila e a agenda mostram. */
export const cursosNow = linkRead("cursosNow", liveByMinute((s) => apply("cursos", baseOf(s)).map((t) => ({ ...withMarks(t), nome: t.name, desde: new Date(end(t)).toISOString() }))), () => NONE);
/** O que o Início, o menu, a agenda e o sino contam. */
export const queues = () => ({ turmas: cursosNow().filter(toMark) });

const get = (id) => cursosNow().find((t) => t.id === id) || fail("nao-existe", "Não encontramos esta turma.", 404);
const open = (id) => { const t = get(id); if (t.canceled) fail("turma-cancelada", "Esta turma foi cancelada."); if (over(t)) fail("turma-passou", "Esta turma já terminou."); return t; };
const FIELDS = ["name", "text", "curso", "place", "how", "date", "start", "hours", "seats"];
export const NEW = () => ({ name: "", text: "", curso: "", place: "", how: "", date: "", start: 9, hours: 3, seats: CLASS_SEATS });
/** id vazio cria. Menos lugares do que inscritos não tira ninguém: só fecha novas inscrições. */
export const saveClass = link("saveClass", (id, data) => {
  const old = id ? open(id) : null, t = Object.fromEntries(FIELDS.map((k) => [k, typeof data[k] === "string" ? data[k].trim() : data[k]]));
  const wrong = Object.values(classErrors(t, { started: !!old && begun(old) }))[0];
  if (wrong) fail("dado-invalido", wrong, 400);
  if (old && begun(old) && ["date", "start", "hours"].some((k) => old[k] !== t[k])) fail("data", "A turma já começou. O dia e o horário não mudam mais.", 400);
  if (old) return record("cursos", "turma.editar", [{ id, nome: t.name, alvo: id, patch: t }]);
  const made = `nova-${Date.now()}`;
  record("cursos", "turma.criar", [{ id: made, nome: t.name, alvo: made, patch: { ...t, novo: true, canceled: false, reason: "", people: [] } }]);
});
/** O motivo é o que os inscritos leem. */
export const cancelClass = link("cancelClass", (id, motivo) => {
  const t = open(id), text = motivo.trim();
  if (text.length < 10) fail("dado-invalido", "Explique em pelo menos 10 letras. A pessoa vai ler.", 400);
  if (t.people.some((p) => p.stage === "concluiu")) fail("turma-concluida", "Alguém já concluiu esta turma. Tire a marca antes de cancelar.");
  record("cursos", "turma.cancelar", [{ id, nome: t.name, alvo: id, patch: { canceled: true, reason: text }, detalhe: { motivo: text } }]);
});
/** marks: { conta: "concluiu" | "presente" | "faltou" | "inscrita" }. "inscrita" tira a marca. Na API vão todas juntas, com `null` no lugar de "inscrita". */
export const markClass = link("markClass", (id, marks) => {
  const t = get(id), em = new Date().toISOString(), ids = Object.keys(marks);
  if (t.canceled) fail("turma-cancelada", "Esta turma foi cancelada.");
  if (hoursUntil(t) > 0) fail("cedo", "Marque a presença depois que a turma começar.");
  if (ids.some((c) => !t.people.some((p) => p.conta === c))) fail("nao-existe", "Alguém desta lista não está mais na turma. Atualize a página.", 404);
  const marcas = Object.fromEntries([...t.people.filter((p) => p.marcadaEm), ...ids.map((c) => ({ conta: c, stage: marks[c], marcadaEm: marks[c] === "inscrita" ? null : em }))].map((p) => [p.conta, { stage: p.stage, marcadaEm: p.marcadaEm }]));
  record("cursos", "turma.marcar", [{ id, nome: t.name, alvo: id, patch: { marcas }, detalhe: { pessoas: ids.length } }]);
});

