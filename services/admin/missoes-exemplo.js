/** As missões e os casos de exemplo, nos quatro volumes. Todo caso é de uma pessoa que está na equipe de uma missão da lista: os números batem em toda tela. */
import { addDays, clock, role, today } from "@/lib/missions";
import { feeOf } from "@/lib/fee";
import { FIRST_RULES } from "@/lib/rules";
import { personName, sample, shopName } from "@/services/admin/demo";

const HOUR = 3600000;
const IDS = ["caixa", "reposicao", "limpeza", "acougue", "embalagem", "estoque", "padaria"];
export const startOf = (m) => new Date(`${m.date}T00:00`).getTime() + m.start * HOUR;
export const endAt = (m) => startOf(m) + m.hours * HOUR;
/** seed escolhe função, loja e pessoas. A taxa e as regras são as de quando a missão nasceu. */
function make(id, seed, date, many, more) {
  const job = role(IDS[seed % IDS.length]), seats = 1 + (seed % 4);
  return { id, seed, role: job.id, name: job.name, date, start: 7 + ((seed * 3) % 13), hours: 4, rate: job.rate, seats, reservadas: seats, feitas: 0, faltas: 0, chegaram: 0, semCheckin: [], prepaid: true, taxa: FIRST_RULES.COMPANY_FEE,
    empresa: { id: `e${seed % (many ? 300 : 21)}`, nome: shopName(seed % (many ? 300 : 21), many) }, unidade: { nome: seed % 2 ? "Vila Nova" : "Centro" }, ...more };
}
const free = (i) => (i % 5 === 1 ? 1 : i % 11 === 7 ? 2 : 0);
/** As missões de hoje. semCheckin: quem passou da tolerância sem entrar, com os minutos desde o começo. */
export function todayOf(volume, now) {
  const n = { novo: 0, poucos: 1, comum: 14, muitos: 120 }[volume], many = volume === "muitos", at = new Date(now), hour = at.getHours() + at.getMinutes() / 60;
  let late = 0;
  return Array.from({ length: n }, (_, i) => {
    const m = make(`m${i}`, i, today(), many), reservadas = Math.max(0, m.seats - free(i)), over = m.start + m.hours <= hour, on = !over && m.start <= hour;
    const missing = on && hour - m.start > FIRST_RULES.TOLERANCE && reservadas && late++ % 3 === 0 ? Math.min(reservadas, 1 + (i % 2)) : 0;
    return { ...m, reservadas, feitas: over ? reservadas : 0, chegaram: over || on ? reservadas - missing : 0, state: over ? "encerrada" : on ? "acontecendo" : "proxima",
      semCheckin: Array.from({ length: missing }, (_, k) => ({ conta: `p${i + k + 40}`, nome: personName(i + k + 40, many), minutos: Math.round((hour - m.start) * 60) })) };
  }).sort((a, b) => a.start - b.start);
}
/** De amanhã em diante. */
export function nextOf(volume) {
  const [n, perDay] = { novo: [0, 1], poucos: [2, 1], comum: [26, 3], muitos: [300, 24] }[volume];
  return Array.from({ length: n }, (_, i) => { const m = make(`f${i}`, i + 200, addDays(today(), 1 + Math.floor(i / perDay)), volume === "muitos"); return { ...m, reservadas: Math.max(0, m.seats - free(i) - (i % 7 === 3 ? 1 : 0)), state: "proxima" }; }).sort((a, b) => startOf(a) - startOf(b));
}
/** Os últimos 29 dias, da mais nova à mais antiga. moves: as contas por dia do Início. Em "muitos", só uma parte de cada dia. */
export function pastOf(volume, moves) {
  const many = volume === "muitos", canceled = { novo: 0, poucos: 0, comum: 3, muitos: 20 }[volume], day = (iso) => Math.round((new Date(`${today()}T12:00`) - new Date(`${iso}T12:00`)) / 864e5);
  const list = moves.filter((d) => d.dia < today()).flatMap((d) => Array.from({ length: Math.min(d.missoes, 30) }, (_, i) => { const m = make(`p${day(d.dia)}-${i}`, day(d.dia) * 30 + i, d.dia, many); return { ...m, state: "encerrada", feitas: m.seats, chegaram: m.seats }; }));
  const off = Array.from({ length: canceled }, (_, i) => make(`x${i}`, 700 + i * 3, addDays(today(), 4 - i * 3), many, { state: "cancelada", reservadas: i % 2, cancelamento: { em: new Date(Math.min(startOf({ date: addDays(today(), 4 - i * 3), start: 7 }) - 864e5, Date.now() - 36e5)).toISOString(), por: ["Sônia Prado", "Rui Tavares"][i % 2], motivo: ["A loja não vai abrir", "", "Publiquei errado"][i % 3] } }));
  return [...list, ...off].sort((a, b) => startOf(b) - startOf(a) || a.id.localeCompare(b.id));
}
export const inDays = (h) => h * 24 * HOUR;
/** Quantas horas a falta de número `vez` suspende, pela regra de quando a pessoa reservou. */
export const pauseDays = (vez, dias = FIRST_RULES.PAUSE_DAYS) => dias[Math.min(vez, dias.length) - 1];

const TELL = {
  horas: [["Cheguei no horário. O leitor da entrada estava desligado.", "Ela saiu antes de fechar o setor."], ["O caixa estava cheio e não achei quem tinha o código.", "O combinado era até mais cedo."]],
  negadas: [["funcao", "Queriam que eu carregasse caixas, e a missão era outra.", "A pessoa não quis fazer o que foi pedido."], ["cheio", "Disseram que já tinha gente no meu lugar.", "Chegou quando a equipe já estava completa."], ["cadastro", "Não acharam meu nome na lista.", "Ninguém se apresentou com esse nome."]],
  suspensoes: ["Passei mal e fui para o posto de saúde.", "O ônibus quebrou no caminho.", "Meu filho ficou doente de manhã."],
};
/** Um trecho da missão, começando `late` horas depois e acabando `soon` antes. */
const part = (m, late, soon, text) => ({ from: clock(m.start + late), to: clock(m.start + m.hours - soon), hours: m.hours - late - soon, text });
/**
 * Os casos: { horas, negadas, suspensoes, faltas }. Cada um pega o primeiro lugar de uma missão que terminou antes de ele chegar.
 * people: { id da missão: { conta, nome, status, caso, tipo } }.
 */
export function casesOf(volume, em, past) {
  const many = volume === "muitos", left = past.filter((m) => m.state === "encerrada"), people = {};
  const take = (before) => { const i = left.findIndex((m) => endAt(m) <= before); return left.splice(i < 0 ? 0 : i, 1)[0]; };
  const put = (tipo, status) => (x, i) => {
    const m = take(Date.parse(x.desde));
    if (!m) return null;
    people[m.id] = { conta: x.conta, nome: x.nome, status, tipo, caso: x.id };
    return [{ ...x, tipo, person: { id: x.conta, name: x.nome }, place: m.empresa.nome, unit: m.unidade.nome, mission: { id: m.id, role: m.role, name: m.name, date: m.date, start: m.start, hours: m.hours, rate: m.rate, taxa: m.taxa } }, m, i];
  };
  const build = (id, tipo, status, more) => sample(id, volume, em).map(put(tipo, status)).filter(Boolean).map(([x, m, i]) => ({ ...x, ...more(x, m, i) }));
  const horas = build("horas", "horas", "analise", (x, m, i) => { const [a, b] = TELL.horas[i % 2]; return { participacao: x.id, caso: { stage: "revisao", ...part(m, 0, 0, a), offer: part(m, i % 2 ? 0.5 : 0, i % 2 ? 0.5 : 1, b) } }; });
  const negadas = build("negadas", "entrada", "barrada", (x, m, i) => { const [reason, text, reply] = TELL.negadas[i % 3]; return { participacao: x.id, vez: 1 + (i % 4), caso: { stage: "revisao", reason, text, reply } }; });
  const mark = (m, vez, at) => { const marcadaEm = new Date(at).toISOString(), ate = at + inDays(pauseDays(vez)); return { vez, marcadaEm, valor: m.rate * m.hours, cobra: m.rate * m.hours + feeOf(m.rate * m.hours, m.taxa), saldo: 60 + ((m.seed * 37) % 1900), suspensao: ate > em ? { ate: new Date(ate).toISOString() } : null }; };
  const suspensoes = build("suspensoes", "falta", "falta", (x, m, i) => ({ participacao: `f-${x.id}`, caso: { text: TELL.suspensoes[i % 3] }, ...mark(m, 1 + (i % 4), endAt(m)) }));
  const n = { novo: 0, poucos: 0, comum: 6, muitos: 120 }[volume];
  const own = Array.from({ length: n }, (_, i) => ({ id: `falta-${i}`, conta: `p${i * 5 + 11}`, nome: personName(i * 5 + 11, many), desde: new Date(em - (5 + i * (many ? 5 : 31)) * HOUR).toISOString() })).map(put("falta", "falta")).filter(Boolean)
    .map(([x, m, i]) => ({ ...x, ...mark(m, 1 + (i % 3), endAt(m)), outraSuspensao: i % 5 === 2 ? { ate: new Date(em + inDays(3)).toISOString() } : null }));
  const faltas = [...own, ...suspensoes.map((s) => ({ ...s, id: s.participacao, caso: undefined, justificativa: s.id, outraSuspensao: null }))].sort((a, b) => b.marcadaEm.localeCompare(a.marcadaEm));
  return { horas, negadas, suspensoes, faltas, people };
}
