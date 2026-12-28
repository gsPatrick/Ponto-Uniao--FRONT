/** Os relatórios da demonstração, com a mesma resposta da API. Com a API ligada, nada daqui roda. */
import { hoursText } from "@/lib/bills";
import { priced, unitsOf } from "@/lib/company";
import { feeName } from "@/lib/fee";
import { addDays, isOver, known, monthKey, monthName, role, ROLES, shortDate, time, today } from "@/lib/missions";
import { REPORTS, SIZE } from "@/lib/reports";
import { has } from "@/lib/search";
import { brl } from "@/lib/themes";
import { earned, hoursOf, mineOf, payDay, received } from "@/lib/worker";
import { notesNow, requestsNow } from "@/services/admin/atendimento";
import { empresasNow, pessoasNow } from "@/services/admin/contas";
import { faturasNow, recargasNow, saldosNow } from "@/services/admin/dinheiro";
import { gainOf } from "@/services/admin/home";
import { faltasNow, missoesNow } from "@/services/admin/missoes";
import { pixNow } from "@/services/admin/pix";
import { getSnapshot, ME } from "@/services/missions";
import { adminStore, companyStore, workerStore } from "@/services/settings";

const join = (...p) => p.filter(Boolean).join(", "), many = (n, one, more) => `${n.toLocaleString("pt-BR")} ${n === 1 ? one : more}`, jobs = (n) => many(n, "missão", "missões");
const add = (l, f) => Math.round(l.reduce((t, x) => t + (f(x) || 0) * 100, 0)) / 100, n = (v) => v.toLocaleString("pt-BR"), day = (at) => (at ? at.slice(0, 10) : "");
const roleName = (id) => (known(id) ? role(id).name : id || "Outra função"), stars = (v) => many(v, "estrela", "estrelas"), avg = (l) => (l.length ? (add(l, (x) => x.v) / l.length).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) : "Nenhuma");
const TONE = { veio: "certo", marcada: "espera", conferida: "certo", conferir: "espera", pago: "certo", enviando: "espera", paga: "certo", aberta: "espera", confirmada: "certo", diferente: "certo", conferencia: "espera", aguardando: "espera", encerrada: "certo", acontecendo: "espera", proxima: "espera", respondido: "certo", encerrado: "certo", atendimento: "espera" };
const HOURS = [["conferida", "Horas confirmadas"], ["conferir", "Horas a confirmar"]], CAME = [["veio", "Compareceu"], ["faltou", "Faltou"], ["barrada", "Não entrou na loja"], ["marcada", "Marcada"]], LEFT = [...CAME, ["cancelou", "Cancelou"], ["perdeu", "Perdeu o lugar"]];
const MISSION = [["proxima", "Próxima"], ["acontecendo", "Acontecendo"], ["encerrada", "Encerrada"], ["cancelada", "Cancelada"]], BILL = [["vencida", "Vencida"], ["aberta", "Em aberto"], ["paga", "Paga"]];
const MOVES = [["recarga", "Recarga"], ["missao", "Missão"], ["estorno", "Estorno"], ["devolucao", "Devolução"], ["ajuste", "Ajuste"]], ACCOUNT = [["ativa", "Ativa"], ["bloqueada", "Bloqueada"], ["desativada", "Desativada"], ["encerrada", "Encerrada"]];
const PHASE = [["aguardando", "Esperando pagamento"], ["conferencia", "Para conferir"], ["confirmada", "Confirmada"], ["diferente", "Confirmada com outro valor"], ["recusada", "Recusada"], ["vencida", "Vencida"], ["cancelada", "Cancelada"]];
const HELP = [["enviado", "Esperando resposta"], ["atendimento", "Em atendimento"], ["respondido", "Respondido"], ["encerrado", "Encerrado"]], HELP_KIND = { suporte: "Suporte", lgpd: "Dados pessoais", seguro: "Seguro", conta: "Revisão da conta" };
const cameOf = (s) => (["presente", "finalizada", "analise"].includes(s) ? "veio" : s === "falta" ? "faltou" : ["reservada", "confirmada"].includes(s) ? "marcada" : "barrada"), DONE = ["finalizada", "analise"];
const stateOf = (m) => m.state ?? (m.canceled ? "cancelada" : isOver(m) ? "encerrada" : m.people.some((p) => p.status === "presente") ? "acontecendo" : "proxima");
const of = (l, s) => l.filter((x) => x.situacao === s), sums = (...s) => (l) => s.map(([k, f]) => [k, f(l)]), money = (f) => (l) => brl(add(l, f)), size = (l) => n(l.length);

/** Linha: { id, data, texto, apoio, valor, situacao, funcao, unidade, v: o número da soma, ... }. */
const WORK = () => mineOf(getSnapshot().missions);
const OWN = () => { const units = unitsOf(companyStore.get()).map((u) => u.id); return getSnapshot().missions.filter((m) => m.company === "modelo" && units.includes(m.unitId ?? m.unit)); };
const PEOPLE = () => OWN().flatMap((m) => m.people.map((p) => ({ m, p })));
const unitOf = (m) => m.unitId ?? m.unit;
const paidMonth = (p) => monthKey(payDay(p));
const byKey = (list, key, make) => { const all = new Map(); for (const x of list) { const k = key(x); all.set(k, [...(all.get(k) ?? []), x]); } return [...all].map(([k, l]) => make(k, l)); };
const workCost = ({ m, p }) => { const pay = earned(m, p); return { pay, total: priced(m, pay), hours: m.rate ? pay / m.rate : 0 }; };
const DEMO = {
  autonomo: {
    ganhos: { states: HOURS, rows: () => WORK().filter(({ me }) => DONE.includes(me.status)).map(({ m, me }) => { const v = earned(m, me); return { id: m.id, data: m.date, texto: m.place, apoio: join(roleName(m.role), m.unit, time(m)), valor: brl(v), v, h: v / m.rate, funcao: m.role, situacao: me.status === "analise" || !me.hoursOk ? "conferir" : "conferida" }; }),
      sums: sums(["Valor das missões", money((x) => x.v)], ["Missões", size], ["Horas", (l) => hoursText(add(l, (x) => x.h))], ["Horas a confirmar", (l) => size(of(l, "conferir"))]) },
    recebimentos: { states: [["pago", "Recebido"], ["enviando", "A caminho"]], rows: () => received(getSnapshot()).map((p) => ({ id: p.id, data: payDay(p), texto: p.early ? "Antecipação" : "Repasse da semana", apoio: join(jobs(p.items.length), p.fee > 0 && `taxa de ${brl(p.fee)}`), valor: brl(p.total), v: p.total, fee: p.fee, situacao: p.situacao === "enviando" ? "enviando" : "pago" })),
      sums: sums(["Recebido", (l) => brl(add(of(l, "pago"), (x) => x.v))], ["A caminho", (l) => brl(add(of(l, "enviando"), (x) => x.v))], ["Taxa de antecipação", money((x) => x.fee)], ["Pix", size]) },
    meses: { byMonth: true, rows: () => byKey(received(getSnapshot()).filter((p) => p.situacao !== "enviando"), paidMonth, (k, l) => { const items = l.flatMap((p) => p.items), v = add(l, (p) => p.total); return { id: k, data: `${k}-01`, texto: monthName(k), apoio: jobs(items.length), valor: brl(v), v, gain: add(items, (i) => i.pay), jobs: items.length, h: add(items, hoursOf) }; }),
      sums: sums(["Recebido", money((x) => x.v)], ["Valor das missões", money((x) => x.gain)], ["Missões", (l) => n(add(l, (x) => x.jobs))], ["Horas", (l) => hoursText(add(l, (x) => x.h))]) },
    gastos: { states: () => [...new Set(workerStore.get().gastos.map((g) => g.tipo))].map((t) => [t, t]), rows: () => workerStore.get().gastos.map((g) => ({ id: g.id, data: g.data, texto: g.tipo, apoio: g.nota, valor: brl(g.valor), v: g.valor, situacao: g.tipo, plain: true })), sums: sums(["Total de gastos", money((x) => x.v)], ["Anotações", size]) },
    presenca: { states: LEFT, rows: () => WORK().map(({ m, me }) => ({ id: m.id, data: m.date, texto: m.place, apoio: join(roleName(m.role), time(m)), funcao: m.role, situacao: cameOf(me.status) })), sums: sums(["Compareceu", (l) => size(of(l, "veio"))], ["Faltas", (l) => size(of(l, "faltou"))], ["Cancelou", (l) => size(of(l, "cancelou"))], ["Reservas", size]) },
    avaliacoes: { states: [5, 4, 3, 2, 1].map((s) => [String(s), stars(s)]), rows: () => WORK().filter(({ me }) => me.rating > 0).map(({ m, me }) => ({ id: m.id, data: m.date, texto: m.place, apoio: join(roleName(m.role), me.ratingText), valor: stars(me.rating), v: me.rating, funcao: m.role, situacao: String(me.rating), plain: true })), sums: sums(["Nota média", avg], ["Avaliações", size], ["Com 5 estrelas", (l) => size(of(l, "5"))]) },
  },
  empresa: {
    gastos: { states: HOURS, rows: () => PEOPLE().filter(({ p }) => DONE.includes(p.status)).map((x) => { const { m, p } = x, c = workCost(x); return { id: `${m.id}-${p.id}`, data: m.date, texto: p.name, apoio: join(roleName(m.role), m.unit, hoursText(c.hours)), valor: brl(c.total), v: c.total, pay: c.pay, h: c.hours, funcao: m.role, unidade: unitOf(m), situacao: p.status === "analise" || !p.hoursOk ? "conferir" : "conferida" }; }),
      sums: (l) => [["Total", brl(add(l, (x) => x.v))], ["Pessoas", brl(add(l, (x) => x.pay))], [feeName(), brl(add(l, (x) => x.v) - add(l, (x) => x.pay))], ["Horas", hoursText(add(l, (x) => x.h))]] },
    unidades: { group: true, rows: () => PEOPLE().filter(({ p }) => DONE.includes(p.status)).map((x) => ({ ...workCost(x), id: `${unitOf(x.m)}-${x.m.role}`, data: x.m.date, mission: x.m.id, unit: x.m.unit, funcao: x.m.role, unidade: unitOf(x.m) })),
      merge: (l) => byKey(l, (x) => x.id, (id, g) => { const v = add(g, (x) => x.total), k = new Set(g.map((x) => x.mission)).size; return { id, data: "", texto: g[0].unit, apoio: join(roleName(g[0].funcao), jobs(k), hoursText(add(g, (x) => x.hours))), valor: brl(v), v, jobs: k, people: g.length, h: add(g, (x) => x.hours) }; }).sort((a, b) => b.v - a.v),
      sums: sums(["Total", money((x) => x.v)], ["Missões", (l) => n(add(l, (x) => x.jobs))], ["Trabalhos", (l) => n(add(l, (x) => x.people))], ["Horas", (l) => hoursText(add(l, (x) => x.h))]) },
    saldo: { states: MOVES, rows: () => { const ids = unitsOf(companyStore.get()).map((u) => u.id); return getSnapshot().company.moves.filter((v) => ids.includes(v.unit)).map((v) => ({ id: v.id, data: day(v.at), texto: MOVES.find(([k]) => k === v.kind)?.[1] ?? "Movimento", apoio: join(v.unit, v.text), valor: brl(v.value), v: v.value, unidade: v.unit, situacao: v.kind, plain: true })); },
      sums: sums(["Diferença no período", money((x) => x.v)], ["Entrou", (l) => brl(add(l.filter((x) => x.v > 0), (x) => x.v))], ["Saiu", (l) => brl(-add(l.filter((x) => x.v < 0), (x) => x.v))], ["Movimentos", size]) },
    estornos: { rows: () => DEMO.empresa.saldo.rows().filter((x) => x.situacao === "estorno"), sums: sums(["Total que voltou", money((x) => x.v)], ["Estornos", size]) },
    faturas: { states: BILL, rows: () => getSnapshot().company.invoices.map((f) => { const key = monthKey(today(), -f.month), paid = f.status === "Paga", due = f.due ?? `${monthKey(today(), -f.month - 1)}-10`; return { id: f.id, data: due, texto: monthName(key), apoio: `vence em ${shortDate(due)}`, valor: brl(f.total), v: f.total, unidade: f.unit, situacao: paid ? "paga" : due < today() ? "vencida" : "aberta" }; }),
      sums: sums(["Total", money((x) => x.v)], ["Pago", (l) => brl(add(of(l, "paga"), (x) => x.v))], ["Falta pagar", (l) => brl(add(l.filter((x) => x.situacao !== "paga"), (x) => x.v))], ["Faturas", size]) },
    missoes: { states: MISSION, rows: () => OWN().map((m) => ({ id: m.id, data: m.date, texto: roleName(m.role), apoio: join(m.unit, time(m)), valor: `${m.people.length} de ${m.seats}`, seats: m.seats, taken: m.people.length, funcao: m.role, unidade: unitOf(m), situacao: stateOf(m) })),
      sums: (l) => seatSums(l) },
    presenca: { states: CAME, rows: () => PEOPLE().filter(({ m }) => !m.canceled).map(({ m, p }) => ({ id: `${m.id}-${p.id}`, data: m.date, texto: p.name, apoio: join(roleName(m.role), m.unit, time(m)), funcao: m.role, unidade: unitOf(m), situacao: cameOf(p.status) })), sums: sums(["Compareceram", (l) => size(of(l, "veio"))], ["Faltas", (l) => size(of(l, "faltou"))], ["Não entraram", (l) => size(of(l, "barrada"))], ["Reservas", size]) },
    pessoas: { group: true, rows: () => PEOPLE().filter(({ p }) => DONE.includes(p.status) || p.status === "falta").map((x) => ({ id: x.p.id, data: x.m.date, texto: x.p.name, name: x.p.name, missed: x.p.status === "falta", h: x.p.status === "falta" ? 0 : workCost(x).hours, funcao: x.m.role, unidade: unitOf(x.m) })),
      merge: (l) => byKey(l, (x) => x.id, (id, g) => { const k = g.filter((x) => !x.missed).length, f = g.length - k, h = add(g, (x) => x.h); return { id, data: "", texto: g[0].name, apoio: join(hoursText(h), f > 0 && many(f, "falta", "faltas")), valor: many(k, "trabalho", "trabalhos"), k, f, h }; }).sort((a, b) => b.k - a.k),
      sums: sums(["Pessoas", size], ["Trabalhos feitos", (l) => n(add(l, (x) => x.k))], ["Horas", (l) => hoursText(add(l, (x) => x.h))], ["Faltas", (l) => n(add(l, (x) => x.f))]) },
  },
  admin: {
    ganho: { group: true, rows: () => gainOf(adminStore.get().volume).flatMap((m) => [...(m.empresas ?? []).map((e) => ({ id: e.id, data: `${m.mes}-01`, texto: e.nome, name: e.nome, taxa: e.taxa, base: e.base, jobs: e.missoes })), ...(m.antecipacoes > 0 ? [{ id: "antecipacoes", data: `${m.mes}-01`, texto: "Antecipações", name: "Antecipações", taxa: m.antecipacoes, base: 0, jobs: 0 }] : [])]),
      merge: (l) => byKey(l, (x) => x.id, (id, g) => { const v = add(g, (x) => x.taxa), base = add(g, (x) => x.base), k = add(g, (x) => x.jobs); return { id, data: "", texto: g[0].name, apoio: id === "antecipacoes" ? "Taxa de quem recebeu antes" : join(jobs(k), `${brl(base)} das pessoas`), valor: brl(v), v, base }; }).sort((a, b) => b.v - a.v),
      sums: sums(["Ganho do Ponto União", money((x) => x.v)], ["De missões", (l) => brl(add(l.filter((x) => x.id !== "antecipacoes"), (x) => x.v))], ["De antecipações", (l) => brl(add(l.filter((x) => x.id === "antecipacoes"), (x) => x.v))], ["Pago às pessoas", money((x) => x.base)]) },
    pix: { states: [["enviando", "Falta pagar"], ["pago", "Feito"], ["falhou", "Devolvido"]], rows: () => pixNow().map((p) => ({ id: p.id, data: p.date, texto: p.nome, apoio: join(p.early ? "Antecipação" : "Repasse da semana", p.modo === "automatico" ? "pela Efí" : "manual", p.fee > 0 && `taxa de ${brl(p.fee)}`), valor: brl(p.total), v: p.total, situacao: p.situacao })),
      sums: sums(["Pago", (l) => brl(add(of(l, "pago"), (x) => x.v))], ["Falta pagar", (l) => brl(add(of(l, "enviando"), (x) => x.v))], ["Devolvido", (l) => brl(add(of(l, "falhou"), (x) => x.v))], ["Pix", size]) },
    recargas: { states: PHASE, rows: () => recargasNow().map((r) => ({ id: r.id, data: day(r.criadaEm), texto: r.nome, apoio: join(r.unidade.nome, r.modo === "automatico" ? "pela Efí" : "manual", r.fase === "diferente" && `pediu ${brl(r.valor)}`), valor: brl(r.recebido ?? r.valor), v: r.recebido ?? 0, asked: r.valor, situacao: r.fase })),
      sums: sums(["Entrou no saldo", money((x) => x.v)], ["Pedido", money((x) => x.asked)], ["Recargas", size], ["Para conferir", (l) => size(of(l, "conferencia"))]) },
    saldos: { still: true, rows: () => saldosNow().map((u) => ({ id: u.id, data: "", texto: u.empresa.nome, apoio: join(u.nome, u.reservado > 0 && `${brl(u.reservado)} em missões`), valor: brl(u.saldo), v: u.saldo, kept: u.reservado })).sort((a, b) => b.v - a.v),
      sums: sums(["Saldo das empresas", (l) => brl(add(l.filter((x) => x.v > 0), (x) => x.v))], ["Reservado em missões", money((x) => x.kept)], ["Devendo", (l) => brl(-add(l.filter((x) => x.v < 0), (x) => x.v))], ["Unidades", size]) },
    faturas: { states: BILL, rows: () => faturasNow().map((f) => ({ id: f.id, data: f.vencimento, texto: f.nome, apoio: join(monthName(f.competencia), `vence em ${shortDate(f.vencimento)}`), valor: brl(f.total), v: f.total, situacao: f.state })), sums: sums(["Total", money((x) => x.v)], ["Pago", (l) => brl(add(of(l, "paga"), (x) => x.v))], ["Falta receber", (l) => brl(add(l.filter((x) => x.situacao !== "paga"), (x) => x.v))], ["Faturas", size]) },
    missoes: { states: MISSION, rows: () => missoesNow().map((m) => ({ id: m.id, data: m.date, texto: m.empresa.nome, apoio: join(m.name, m.unidade.nome, time(m)), valor: `${m.reservadas} de ${m.seats}`, seats: m.seats, taken: m.reservadas, funcao: m.role, situacao: m.state })), sums: (l) => seatSums(l) },
    funcoes: { group: true, rows: () => DEMO.admin.missoes.rows().filter((m) => m.situacao !== "cancelada"),
      merge: (l) => byKey(l, (x) => x.funcao, (id, g) => { const seats = add(g, (x) => x.seats), taken = add(g, (x) => x.taken); return { id, data: "", texto: roleName(id), apoio: `${n(taken)} de ${many(seats, "lugar ocupado", "lugares ocupados")}`, valor: jobs(g.length), k: g.length, seats, taken }; }).sort((a, b) => b.k - a.k),
      sums: sums(["Missões", (l) => n(add(l, (x) => x.k))], ["Lugares", (l) => n(add(l, (x) => x.seats))], ["Lugares ocupados", (l) => n(add(l, (x) => x.taken))], ["Funções", size]) },
    presenca: { states: LEFT, rows: () => faltasNow().map((f) => ({ id: f.id, data: f.mission.date, texto: f.nome, apoio: join(f.place, f.mission.name, time(f.mission)), funcao: f.mission.role, situacao: "faltou" })), sums: sums(["Compareceram", (l) => size(of(l, "veio"))], ["Faltas", (l) => size(of(l, "faltou"))], ["Cancelaram", (l) => size(of(l, "cancelou"))], ["Reservas", size]) },
    avaliacoes: { states: [["pessoa", "A loja avaliou a pessoa"], ["loja", "A pessoa avaliou a loja"]], rows: () => notesNow().filter((x) => x.nota?.stars > 0).map((x) => { const store = x.quem !== "pessoa"; return { id: x.id, data: x.date, texto: store ? `${x.pessoa} avaliou ${x.loja}` : `${x.loja} avaliou ${x.pessoa}`, apoio: join(x.name, x.nota.text), valor: stars(x.nota.stars), v: x.nota.stars, funcao: ROLES.find((r) => r.name === x.name)?.id, situacao: store ? "loja" : "pessoa", plain: true }; }),
      sums: sums(["Nota média", avg], ["Avaliações", size], ["Com 5 estrelas", (l) => size(l.filter((x) => x.v === 5))], ["Com 1 ou 2 estrelas", (l) => size(l.filter((x) => x.v <= 2))]) },
    autonomos: { states: ACCOUNT.filter(([k]) => ["ativa", "desativada"].includes(k)), rows: () => pessoasNow().map((p) => ({ id: p.id, data: day(p.criadoEm), texto: p.nome, apoio: join(p.nota && `nota ${p.nota.toLocaleString("pt-BR")}`, p.faltas > 0 && many(p.faltas, "falta", "faltas"), `entrou em ${shortDate(day(p.criadoEm))}`), valor: jobs(p.missoesFeitas), k: p.missoesFeitas, f: p.faltas, situacao: p.situacao, plain: p.situacao === "ativa" })),
      sums: sums(["Autônomos", size], ["Já trabalharam", (l) => size(l.filter((x) => x.k > 0))], ["Missões feitas", (l) => n(add(l, (x) => x.k))], ["Faltas", (l) => n(add(l, (x) => x.f))]) },
    empresas: { states: ACCOUNT, rows: () => empresasNow().map((e) => ({ id: e.id, data: day(e.criadoEm), texto: e.nome, apoio: join(many(e.unidades.length, "unidade", "unidades"), `entrou em ${shortDate(day(e.criadoEm))}`), valor: jobs(e.missoes ?? e.missoesPublicadas ?? 0), k: e.missoes ?? e.missoesPublicadas ?? 0, units: e.unidades.length, situacao: e.situacao, plain: e.situacao === "ativa" })),
      sums: sums(["Empresas", size], ["Ativas", (l) => size(of(l, "ativa"))], ["Unidades", (l) => n(add(l, (x) => x.units))], ["Missões publicadas", (l) => n(add(l, (x) => x.k))]) },
    suporte: { states: HELP, rows: () => requestsNow().map((x) => ({ id: x.id, data: day(x.data), texto: x.assunto, apoio: join(x.nome, HELP_KIND[x.grupo]), situacao: x.situacao })), sums: sums(["Pedidos", size], ["Esperando resposta", (l) => size(of(l, "enviado"))], ["Em atendimento", (l) => size(of(l, "atendimento"))], ["Resolvidos", (l) => n(of(l, "respondido").length + of(l, "encerrado").length)]) },
  },
};
function seatSums(l) { const open = l.filter((x) => x.situacao !== "cancelada"); return [["Missões", size(l)], ["Lugares", n(add(open, (x) => x.seats))], ["Lugares ocupados", n(add(open, (x) => x.taken))], ["Canceladas", size(of(l, "cancelada"))]]; }

/** O mesmo período que a API calcula: o mês vai até o último dia. */
export function spanOf({ periodo, de, ate }, hoje = today()) {
  const month = (back, to = back) => ({ de: `${monthKey(hoje, back)}-01`, ate: addDays(`${monthKey(hoje, to - 1)}-01`, -1) });
  return { semana: { de: addDays(hoje, -6), ate: hoje }, mes: month(0), passado: month(1), tres: month(2, 0), ano: { de: `${hoje.slice(0, 4)}-01-01`, ate: `${hoje.slice(0, 4)}-12-31` }, tudo: { de: "2000-01-01", ate: "2999-12-31" }, datas: { de, ate } }[periodo];
}
/** f: os filtros. cursor e limite: a parte da lista; sem limite, vem tudo. */
export function reportDemo(area, id, f, { cursor = 0, limite = SIZE } = {}) {
  const d = DEMO[area][id], info = REPORTS[area].flatMap((t) => t.items).find((x) => x.id === id), states = (typeof d.states === "function" ? d.states() : d.states) ?? [], span = d.still ? {} : spanOf(f);
  const from = d.byMonth || (id === "ganho" && area === "admin") ? `${span.de?.slice(0, 7)}-01` : span.de;
  let list = d.rows().filter((x) => (d.still || (x.data >= from && x.data <= span.ate)) && ["funcao", "situacao", "unidade"].every((k) => !info.filters.includes(k) || !f[k] || x[k] === f[k]) && (!info.filters.includes("busca") || !f.busca?.trim() || has(`${x.texto} ${x.apoio ?? ""}`, f.busca)));
  list = d.merge ? d.merge(list) : [...list].sort((a, b) => (d.still ? 0 : b.data.localeCompare(a.data)));
  const name = (s) => states.find(([k]) => k === s)?.[1];
  const itens = list.slice(cursor, limite ? cursor + limite : undefined).map((x) => ({ id: x.id, data: d.still || d.byMonth ? "" : x.data, texto: x.texto, apoio: x.apoio ?? "", valor: x.valor ?? "", selo: !x.plain && name(x.situacao) ? { texto: name(x.situacao), tom: TONE[x.situacao] ?? "alerta" } : null }));
  return { id, nome: info.name, periodo: span, somas: d.sums(list).map(([nome, valor]) => ({ nome, valor })), situacoes: states.map(([i, nome]) => ({ id: i, nome })), itens, total: list.length };
}
