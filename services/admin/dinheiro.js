/**
 * O dinheiro das empresas e os valores em decisão, nos formatos de /dinheiro em Painel-Rotas.md.
 * O saldo de cada unidade é o de exemplo mais os movimentos feitos aqui; a caixa e a conta de 30 dias do Início saem da mesma soma.
 */
import { addDays, monthKey, today } from "@/lib/missions";
import { COMPANY_FEE, LOW_BALANCE, TOPUP_DAYS } from "@/lib/rules";
import { brl } from "@/lib/themes";
import { personName, sample, shopName } from "@/services/admin/demo";
import { adminNow, apply, fail, live, record } from "@/services/admin/store";
import { link, linkRead } from "@/services/live/ligar";

const HOUR = 3600000, UNITS = 300, cents = (n) => Math.round(n * 100) / 100, sumOf = (l, get) => l.reduce((t, x) => t + Math.round(get(x) * 100), 0) / 100;
const ROLES = ["Operador de caixa", "Reposição", "Limpeza", "Açougue"], WHO = ["Sônia Prado", "Marcos Tavares", "Júlia Antunes"];
/** empresa, unidade, saldo, reservado e a recarga em aberto. */
const LOW = {
  novo: [], poucos: [[0, "Vila Nova", 150, 88, "conferencia"]],
  comum: [[1, "Centro", 18.4, 352, "conferencia"], [2, "Vila Nova", 64, 176, "aguardando"], [0, "Vila Nova", 96.5, 0, "conferencia"], [5, "Centro", 142, 88, ""], [3, "Centro", 187.2, 0, ""]],
  muitos: Array.from({ length: 48 }, (_, i) => [i, i % 2 ? "Vila Nova" : "Centro", [-80000, -7654.32][i] ?? i * 4.05, i === 2 ? 9999999.99 : (i % 4) * 234.5, ["conferencia", "aguardando", ""][i % 3]]),
};
const cnpj = (i) => `00.000.${String(100 + (i % 900))}/0001-${String(10 + (i % 90))}`;
const shop = (i, many) => ({ id: `e${i}`, nome: shopName(i, many), cnpj: cnpj(i), situacao: "ativa" });
/** As unidades de exemplo. O que falta para a caixa de NUMBERS se divide entre as outras, e a última fica com a sobra dos centavos. */
const baseUnits = live(({ volume }) => {
  const many = volume === "muitos", n = NUMBERS[volume], list = LOW[volume].map(([i, nome, saldo, reservado, fase], k) => ({ id: `u${k}`, empresa: shop(i, many), nome, saldo, reservado, fase }));
  const total = many ? UNITS : n.caixa[2], has = new Set(list.map((u) => u.empresa.id)), others = [...(n.caixa[2] ? [0] : []), ...Array.from({ length: total }, (_, i) => i).filter((i) => !has.has(`e${i}`))];
  const left = cents(n.caixa[0] - sumOf(list.filter((u) => u.saldo > 0), (u) => u.saldo)), held = cents(n.caixa[1] - sumOf(list, (u) => u.reservado)), weight = others.map((_, k) => 6 + ((k * 7) % 9)), all = weight.reduce((a, b) => a + b, 0);
  others.forEach((i, k) => list.push({ id: `u${list.length}`, empresa: shop(i, many), nome: "Centro", saldo: cents((left * weight[k]) / all), reservado: held > 0 && k % 2 === 0 ? cents((held * weight[k]) / all) : 0, fase: "" }));
  if (others.length) { const last = list[list.length - 1]; last.saldo = cents(last.saldo + left - sumOf(list.slice(-others.length), (u) => u.saldo)); last.reservado = cents(last.reservado + Math.max(0, held) - sumOf(list.slice(-others.length), (u) => u.reservado)); }
  return list;
});
/** O que foi feito aqui no saldo das empresas, do mais novo ao mais antigo. */
const movesNow = live(() => apply("movimentos", []).sort((a, b) => b.at.localeCompare(a.at)));
/** Todas as unidades, com o saldo de agora. */
const saldosNowDemo = live(() => { const plus = {}; for (const m of movesNow()) plus[m.unit] = cents((plus[m.unit] || 0) + m.value); return baseUnits().map((u) => (plus[u.id] ? { ...u, saldo: cents(u.saldo + plus[u.id]) } : u)); });

/** Recargas: as que esperam conferência são a fila; as outras contam a história. */
const recargasNowDemo = live(({ volume, em }) => {
  const units = baseUnits(), used = new Set(), many = volume === "muitos", at = (h) => new Date(em - h * HOUR).toISOString();
  const unitOf = (id, fase) => { const u = units.find((x) => x.empresa.id === id && x.fase === fase && !used.has(x.id)) || units.find((x) => x.empresa.id === id) || units[0]; used.add(u.id); return u; };
  const make = (id, u, fase, valor, desde, extra) => ({ id, fase, nome: u.empresa.nome, empresa: u.empresa, unidade: { id: u.id, nome: u.nome }, valor, total: valor, recebido: null, codigoPix: "", motivo: "", por: WHO[u.id.length % 3], criadaEm: new Date(Date.parse(desde) - 2 * HOUR).toISOString(), venceEm: new Date(Date.parse(desde) + TOPUP_DAYS * 24 * HOUR).toISOString(), informadaEm: desde, desde, conferidaEm: null, comprovante: null, modo: "manual", ...extra });
  const wait = sample("recargas", volume, em).map((r, i) => make(r.id, unitOf(`e${i % Math.max(1, units.length)}`, "conferencia"), "conferencia", r.total, r.desde, { ...(r.responderAte && { responderAte: r.responderAte, atrasado: r.atrasado }), comprovante: { tipo: i % 2 ? "image/png" : "application/pdf" } }));
  const open = units.filter((u) => u.fase === "aguardando").map((u, i) => make(`aberta-${i}`, u, "aguardando", 500, at(5 + i), { informadaEm: null, ...(i % 3 === 1 && { modo: "automatico" }) }));
  const past = Array.from({ length: { novo: 0, poucos: 1, comum: 14, muitos: 180 }[volume] }, (_, i) => {
    const u = units[(i * 5 + 1) % units.length], fase = i % 9 === 4 ? "recusada" : i % 9 === 6 ? "vencida" : i % 9 === 7 ? "diferente" : "confirmada", valor = many && i === 0 ? 9999999.99 : 200 + ((i * 3) % 8) * 150, when = at(26 + i * 31), paid = fase !== "vencida";
    return make(`passada-${i}`, u, fase, valor, when, { informadaEm: paid ? when : null, conferidaEm: paid ? new Date(Date.parse(when) + 3 * HOUR).toISOString() : null, recebido: fase === "confirmada" ? valor : fase === "diferente" ? valor - 20 : null, codigoPix: (fase === "confirmada" || fase === "diferente") && i % 5 !== 3 ? `E00000000${when.replace(/\D/g, "").slice(0, 12)}EXEMPLO${String(i).padStart(4, "0")}` : "", motivo: fase === "recusada" ? "Não achamos o Pix no extrato" : "", comprovante: paid ? { tipo: "application/pdf" } : null, ...(fase === "confirmada" && i % 9 === 2 && { modo: "automatico", informadaEm: null, comprovante: null, codigoPix: "" }) });
  });
  return apply("recargas", [...wait, ...open, ...past]);
});
const month = (d) => new Date(`${d}-15T12:00:00`).toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
const faturasNowDemo = live(({ volume, em }) => {
  const many = volume === "muitos", late = sample("faturasVencidas", volume, em).map((f, i) => ({ ...f, empresa: shop(i + 1, many), nome: shopName(i + 1, many), state: "vencida", left: f.total, pagaEm: null }));
  const more = (state, n, from) => Array.from({ length: n }, (_, i) => { const back = state === "aberta" ? 0 : 1 + Math.floor(i / 2), vencimento = addDays(today(), state === "aberta" ? 6 + i : -12 - i * 15), total = 180 + ((i * 7) % 11) * 94.5; return { id: `${state}-${i}`, state, empresa: shop((i + from) % UNITS, many), nome: shopName((i + from) % UNITS, many), total, left: state === "paga" ? 0 : total, vencimento, desde: `${addDays(vencimento, -20)}T12:00:00.000Z`, pagaEm: state === "paga" ? `${addDays(vencimento, -2)}T14:10:00.000Z` : null, metodo: state === "paga" ? "pix" : null, back }; });
  const [open, paid] = { novo: [0, 0], poucos: [0, 0], comum: [2, 7], muitos: [60, 200] }[volume];
  return apply("faturas", [...late, ...more("aberta", open, 2), ...more("paga", paid, 1)].map((f) => { const competencia = monthKey(addDays(f.vencimento, -28)); return { ...f, competencia, name: `Fatura de ${month(competencia)}`, notaFiscal: f.state === "paga" && Number(f.id.split("-")[1]) % 3 ? String(1040 + Number(f.id.split("-")[1])) : "" }; }));
});
const jobOf = (i, many) => ({ place: shopName(i % 6, many), role: ROLES[i % 4], date: addDays(today(), -3 - (i % 20)), start: 8 + (i % 6), hours: 4 + (i % 3) });
const retidosNowDemo = live(({ volume, em }) => {
  const many = volume === "muitos", WHY = ["A loja contestou as horas depois de confirmar", "Entrada e saída não batem com a escala", "Duas missões no mesmo horário"];
  const wait = sample("retidos", volume, em).map((r, i) => ({ ...r, item: jobOf(i, many), motivo: WHY[i % 3], situacao: i % 3 === 0 ? "contestado" : "analise", texto: i % 3 === 0 ? "Eu trabalhei até o fim. O gerente da tarde me liberou." : "", fim: null }));
  const past = Array.from({ length: { novo: 0, poucos: 0, comum: 3, muitos: 90 }[volume] }, (_, i) => ({ id: `retido-fim-${i}`, conta: `p${i + 30}`, nome: personName(i + 30, many), valor: 88 + i, item: jobOf(i + 2, many), motivo: WHY[i % 3], situacao: i % 3 === 1 ? "descontado" : "liberado", desconto: i % 3 === 1 ? 20 : 0, texto: "", desde: new Date(em - (90 + i * 30) * HOUR).toISOString(), fim: new Date(em - (60 + i * 30) * HOUR).toISOString(), feito: "antes" }));
  return apply("retidos", [...wait, ...past]);
});
const contestacoesNowDemo = live(({ volume, em }) => {
  const many = volume === "muitos";
  const one = (r, i) => { const bill = i % 2 === 1, item = jobOf(i, many), valor = many && i === 0 ? 9999999.99 : 88 + (i % 5) * 18, units = baseUnits(), u = units[(i * 3 + 1) % Math.max(1, units.length)]; return { ...r, tipo: bill ? "fatura" : "ganho", ...(bill ? { conta: undefined, empresa: true, nome: u.empresa.nome, unit: u.id } : {}), de: bill ? u.empresa.nome : r.nome, loja: bill ? u.nome : item.place, role: item.role, date: item.date, hours: item.hours, valor, motivo: bill ? "A pessoa saiu mais cedo" : "Trabalhei mais horas", texto: bill ? "Saiu às 14h, e a cobrança veio até as 16h." : "Fiquei uma hora a mais porque a outra pessoa atrasou.", situacao: "analise", resposta: "", credito: null }; };
  const wait = sample("contestacoes", volume, em).map(one);
  const past = Array.from({ length: { novo: 0, poucos: 0, comum: 4, muitos: 80 }[volume] }, (_, i) => ({ ...one({ id: `contestacao-fim-${i}`, conta: `p${i + 40}`, nome: personName(i + 40, many), desde: new Date(em - (80 + i * 26) * HOUR).toISOString() }, i + 1), situacao: i % 3 ? "aceita" : "negada", credito: i % 3 ? 18 : null, resposta: i % 3 ? "Conferimos a saída, e você tem razão." : "O horário confere com a entrada e a saída.", feito: "antes" }));
  return apply("contestacoes", [...wait, ...past]);
});
/** O que o Início, o menu, a agenda e o sino contam. */
export const queues = () => ({ recargas: recargasNow().filter((r) => r.fase === "conferencia"), faturasVencidas: faturasNow().filter((f) => f.state === "vencida"), contestacoes: contestacoesNow().filter((c) => !c.feito), retidos: retidosNow().filter((r) => !r.feito) });

/** No formato de GET /dinheiro/saldos-baixos. A recarga em aberto é a mesma da fila de recargas. */
const lowNowDemo = live(() => {
  const open = recargasNow().filter((r) => r.fase === "conferencia" || r.fase === "aguardando");
  const itens = saldosNow().filter((u) => u.saldo < LOW_BALANCE).sort((a, b) => a.saldo - b.saldo).map((u) => { const r = open.find((x) => x.unidade.id === u.id); return { empresa: u.empresa, unidade: { id: u.id, nome: u.nome }, saldo: u.saldo, reservado: u.reservado, recarga: r ? { id: r.id, fase: r.fase, valor: r.valor, criadaEm: r.criadaEm, informadaEm: r.informadaEm } : null }; });
  return { minimo: LOW_BALANCE, empresas: new Set(itens.map((x) => x.empresa.id)).size, itens, total: itens.length };
});
/** A caixa e a conta do Início, com o que foi feito aqui. */
export function moneyNow() {
  const units = saldosNow(), moves = movesNow(), kind = (k) => sumOf(moves.filter((m) => m.kind === k), (m) => m.value), settled = (l) => l.filter((x) => x.feito && x.feito !== "antes"), had = (x) => x.saldo > 0;
  return {
    empresas: { saldo: sumOf(units.filter(had), (u) => u.saldo), quantas: new Set(units.filter(had).map((u) => u.empresa.id)).size, devendo: -sumOf(units.filter((u) => u.saldo < 0), (u) => u.saldo), reservado: sumOf(units, (u) => u.reservado) },
    retido: sumOf(retidosNow().filter((r) => !r.feito), (r) => r.valor), liberado: cents(sumOf(settled(retidosNow()), (r) => r.valor - r.desconto) + sumOf(settled(contestacoesNow()).filter((c) => c.tipo === "ganho"), (c) => c.credito || 0)),
    entrou: { recargas: kind("recarga"), adicionado: kind("adicionado"), correcoes: kind("ajuste") },
  };
}
/** Os movimentos de uma empresa, no formato de GET /dinheiro/empresas/:id/movimentos. Os de exemplo somam exatamente o saldo de cada unidade. */
function movesOfCompanyDemo(empresa) {
  const { em, volume } = adminNow(), units = saldosNow().filter((u) => u.empresa.id === empresa), base = baseUnits(), day = (n, h) => new Date(em - (n * 24 + h) * HOUR).toISOString();
  const old = units.flatMap((u) => {
    const start = base.find((x) => x.id === u.id).saldo, n = volume === "muitos" && empresa === "e2" ? 298 : 5, jobs = Array.from({ length: n }, (_, i) => ({ id: `${u.id}-m${i}`, unit: u.id, kind: i % 5 === 3 ? "estorno" : "missao", value: i % 5 === 3 ? 44 : -(88 + ((i * 3) % 5) * 44), by: "Sistema", at: day(1 + i, 3), text: i % 5 === 3 ? "Lugar que ninguém ocupou" : `${ROLES[i % 4]}, ${1 + (i % 3)} ${i % 3 ? "pessoas" : "pessoa"}` }));
    return [...jobs, { id: `${u.id}-r`, unit: u.id, kind: "recarga", value: cents(start - sumOf(jobs, (x) => x.value)), by: WHO[u.id.length % 3], at: day(n + 2, 1), text: "Pix" }];
  });
  const all = [...movesNow().filter((m) => units.some((u) => u.id === m.unit)), ...old], taken = {}; for (const m of all) if (m.of) taken[m.of] = cents((taken[m.of] || 0) - m.value);
  return { itens: all.map((m) => (m.value > 0 && m.kind !== "missao" && m.kind !== "estorno" ? { ...m, corrigivel: cents(m.value - (taken[m.id] || 0)) } : m)).sort((a, b) => b.at.localeCompare(a.at)), unidades: units.map((u) => ({ id: u.id, name: u.nome, gone: false, value: u.saldo })) };
}

const unitOf = (id) => saldosNow().find((u) => u.id === id) || fail("nao-existe", "Esta unidade não está mais aqui.", 404);
const say = (u) => `${u.empresa.nome}, ${u.nome}`;
/** Um movimento novo no saldo. Vai junto do registro, pelo `outros` de record. */
const move = (unit, kind, value, text, more = {}) => ({ movimentos: { [`mov-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`]: { novo: true, unit, kind, value, text, by: "Equipe", at: new Date().toISOString(), ...more } } });
const reasonOk = (t) => t.trim().length >= 10 || fail("dado-invalido", "Conte o motivo com pelo menos 10 letras.", 400);

const topUp = (id) => recargasNow().find((r) => r.id === id) || fail("nao-existe", "Esta recarga não está mais aqui.", 404);
/** Sem `recebido`, chegou o valor pedido. Vale também para a recusada e a vencida: se o dinheiro apareceu, ele é da empresa. */
function confirmTopUpDemo(id, recebido, codigoPix = "") {
  const r = topUp(id), came = recebido ?? r.valor;
  if (r.fase === "confirmada" || r.fase === "diferente") fail("ja-conferida", "Esta recarga já foi conferida.", 409);
  if (!(came > 0)) fail("valor", "Escreva quanto chegou.");
  const used = codigoPix && recargasNow().find((x) => x.codigoPix === codigoPix);
  if (used) fail("pix-repetido", `Este Pix já foi usado na recarga de ${brl(used.recebido)} de ${used.nome}, unidade ${used.unidade.nome}, confirmada em ${new Date(used.conferidaEm).toLocaleDateString("pt-BR")}.`, 409);
  record("recargas", "recarga.confirmar", [{ id, nome: `${r.nome}, ${r.unidade.nome}`, centavos: Math.round(came * 100), patch: { fase: came === r.valor ? "confirmada" : "diferente", recebido: came, codigoPix, motivo: "", conferidaEm: new Date().toISOString() } }], move(r.unidade.id, "recarga", came, "Pix", { topUp: id }));
}
function refuseTopUpDemo(id, motivo) {
  const r = topUp(id);
  if (r.fase !== "conferencia") fail("ja-conferida", "Esta recarga já foi conferida.", 409);
  reasonOk(motivo); record("recargas", "recarga.recusar", [{ id, nome: `${r.nome}, ${r.unidade.nome}`, centavos: Math.round(r.valor * 100), patch: { fase: "recusada", motivo, conferidaEm: new Date().toISOString() } }]);
}
/** Abrir o comprovante fica registrado. */
const seeProofDemo = (id) => { const r = topUp(id); record("recargas", "recarga.ver-comprovante", [{ id, nome: `${r.nome}, ${r.unidade.nome}` }]); };
function addBalanceDemo(unidade, valor, motivo) {
  const u = unitOf(unidade); if (!(valor > 0)) fail("valor", "Escolha um valor."); reasonOk(motivo);
  record("dinheiro", "saldo.adicionar", [{ id: u.id, nome: say(u), centavos: Math.round(valor * 100), detalhe: { motivo } }], move(u.id, "adicionado", valor, motivo));
}
/** A loja já gastou: `sem-fundo` traz quanto falta, e só segue com mesmoAssim. */
function fixBalanceDemo(empresa, movimento, valor, motivo, mesmoAssim = false) {
  const m = movesOfCompany(empresa).itens.find((x) => x.id === movimento) || fail("nao-existe", "Este movimento não está mais aqui.", 404), u = unitOf(m.unit);
  if (!(valor > 0) || valor > (m.corrigivel || 0)) fail("valor", "O valor é maior do que resta desta entrada."); reasonOk(motivo);
  if (u.saldo - valor < 0 && !mesmoAssim) throw Object.assign(new Error("A loja já usou parte deste saldo."), { code: "sem-fundo", status: 409, falta: cents(valor - Math.max(0, u.saldo)) });
  record("dinheiro", "saldo.corrigir", [{ id: u.id, nome: say(u), centavos: Math.round(valor * 100), detalhe: { motivo } }], { ...move(u.id, "ajuste", -valor, motivo, { of: m.id }), ...(m.topUp && valor === m.corrigivel && { recargas: { [m.topUp]: { codigoPix: "" } } }) }); // tudo tirado: o Pix pode ser de outra recarga
}

const heldOf = (id) => { const r = retidosNow().find((x) => x.id === id) || fail("nao-existe", "Este valor não está mais aqui.", 404); return r.feito ? fail("ja-respondida", "Outra pessoa da equipe já decidiu.") : r; };
const settle = (acao, r, patch, centavos, detalhe) => record("retidos", acao, [{ id: r.id, nome: r.nome, alvo: r.conta, centavos: Math.round(centavos * 100), detalhe, patch: { feito: "sim", fim: new Date().toISOString(), ...patch } }]);
function releaseHeldDemo(id) { const r = heldOf(id); settle("retido.liberar", r, { situacao: "liberado", desconto: 0 }, r.valor); }
function cutHeldDemo(id, desconto, motivo) {
  const r = heldOf(id); if (!(desconto > 0)) fail("valor", "Escolha quanto descontar."); if (desconto > r.valor) fail("desconto-alto", "O desconto é maior que o valor."); reasonOk(motivo);
  settle("retido.descontar", r, { situacao: "descontado", desconto, porque: motivo }, desconto, { motivo });
}
function answerDisputeDemo(id, { aceitar, credito, resposta }) {
  const c = contestacoesNow().find((x) => x.id === id) || fail("nao-existe", "Esta contestação não está mais aqui.", 404);
  if (c.feito) fail("ja-respondida", "Outra pessoa da equipe já respondeu.", 409); reasonOk(resposta);
  if (aceitar && !(credito > 0)) fail("valor", "Escolha o valor."); if (aceitar && c.tipo === "fatura" && credito > c.valor) fail("credito-alto", "O valor é maior que o cobrado.");
  record("contestacoes", aceitar ? "contestacao.aceitar" : "contestacao.negar", [{ id, nome: c.de, alvo: c.conta, ...(aceitar && { centavos: Math.round(credito * 100) }), patch: { feito: "sim", situacao: aceitar ? "aceita" : "negada", credito: aceitar ? credito : null, resposta } }], aceitar && c.tipo === "fatura" ? move(c.unit, "devolucao", credito, "Cobrança contestada e aceita") : {});
}

/** O bloqueio de cada empresa mudado aqui: { id: { bloqueada, motivo, origem } }. A página de Empresas lê o mesmo. */
const blocksNowDemo = live((s) => s.mudou.bloqueios || {});
function blockCompanyDemo(empresa, bloquear, motivo) {
  reasonOk(motivo); if (!!blocksNow()[empresa.id]?.bloqueada === bloquear) fail("situacao", bloquear ? "Esta empresa já está bloqueada." : "Esta empresa já está liberada.", 409);
  record("bloqueios", bloquear ? "empresa.bloquear" : "empresa.liberar", [{ id: empresa.id, nome: empresa.nome, alvo: empresa.id, detalhe: { motivo }, patch: { bloqueada: bloquear, motivo: bloquear ? motivo : "", origem: bloquear ? "equipe" : null } }]);
}
function setInvoiceDemo(id, numero) {
  const f = faturasNow().find((x) => x.id === id) || fail("nao-existe", "Esta fatura não está mais aqui.", 404), n = numero.trim(); if (!n) fail("dado-invalido", "Escreva o número da nota.", 400);
  record("faturas", "fatura.nota-fiscal", [{ id, nome: f.nome, patch: { notaFiscal: n } }]);
}
const owedBill = (id) => { const f = faturasNow().find((x) => x.id === id) || fail("nao-existe", "Esta fatura não está mais aqui.", 404); return f.state === "paga" ? fail("ja-paga", "Esta fatura já foi paga.") : f; };
function confirmBillDemo(id) { const f = owedBill(id); record("faturas", "fatura.confirmar", [{ id, nome: f.nome, centavos: Math.round(f.left * 100), patch: { state: "paga", left: 0, pagaEm: new Date().toISOString(), informadaEm: null } }]); }
function refuseBillDemo(id, motivo) { reasonOk(motivo); const f = owedBill(id); if (!f.informadaEm) fail("nao-informada", "A empresa não avisou que pagou esta fatura."); record("faturas", "fatura.recusar", [{ id, nome: f.nome, detalhe: { motivo }, patch: { informadaEm: null } }]); }
/** comeco, entrou e empresas são da conta de 30 dias de GET /painel. repassado: o que saiu em Pix. */
export const NUMBERS = {
  novo: { abertos: 0, contas: [0, 0, 0, 0], notas: [null, null], caixa: [0, 0, 0], futuro: 0, semChave: [], comeco: 0, entrou: { recargas: 0, faturas: 0, adicionado: 0, correcoes: 0 }, devolvido: 0, repassado: 0, empresas: 0, taxas: 0, antes: [0, 0], previsto: [0, 0] },
  poucos: { abertos: 2, contas: [7, 7, 1, 1], notas: [5, 5], caixa: [820, 88, 1], futuro: 80, semChave: [], comeco: 0, entrou: { recargas: 1408, faturas: 0, adicionado: 0, correcoes: 0 }, devolvido: 0, repassado: 320, empresas: 1, taxas: 32, antes: [0, 0], previsto: [8, 1] },
  comum: { abertos: 21, contas: [412, 38, 23, 3], notas: [4.8, 4.6], caixa: [18240, 6352, 21], futuro: 913.4, semChave: [["Nara Brito", 88], ["Hugo Leal", 72]], comeco: 24360, entrou: { recargas: 45200, faturas: 1450, adicionado: 2100, correcoes: -150 }, devolvido: 1200, repassado: 27318.6, empresas: 21, taxas: 3284.5, antes: [41.6, 11], previsto: [635.2, 31] },
  muitos: { abertos: 28764, contas: [1284903, 98231, 48210, 3127], notas: [4.9, 4.7], caixa: [98765432.1, 45678912.34, 48210], futuro: 23456789.01, semChave: Array.from({ length: 64 }, (_, i) => [personName(i + 9, true), 80 + i]), comeco: 97654321.09, entrou: { recargas: 190000000, faturas: 6543210.1, adicionado: 2300000, correcoes: -77778 }, devolvido: 912345.67, repassado: 87654321.09, empresas: 300, taxas: 9999999.99, antes: [876543.21, 98124], previsto: [4567891.23, 39120] },
};
/** O que cada empresa rendeu, da maior para a menor. A soma é exatamente `total`. */
export function shopsOf(volume, total, share = 1) {
  const n = Math.min(UNITS, Math.max(1, Math.round(NUMBERS[volume].empresas * share))), many = volume === "muitos"; if (!total) return [];
  const w = Array.from({ length: n }, (_, i) => 1 / (i + 2)), all = w.reduce((a, b) => a + b, 0), list = w.map((x, i) => { const taxa = cents((total * x) / all); return { id: `e${i}`, nome: shopName(i, many), missoes: Math.max(1, Math.round((n * 4 * x) / all)), taxa }; });
  list[0].taxa = cents(list[0].taxa + total - sumOf(list, (x) => x.taxa)); return list.map((x) => ({ ...x, base: cents((x.taxa * 100) / COMPANY_FEE) }));
}
export const topShops = (volume, total) => shopsOf(volume, total).slice(0, 5);

const NONE = [], NOTHING = { minimo: 0, itens: [], total: 0 };
/* Sem a API, a demonstração acima. Com ela, o que está em services/live/acoes/. */
export const saldosNow = linkRead("saldosNow", saldosNowDemo, () => NONE);
export const recargasNow = linkRead("recargasNow", recargasNowDemo, () => NONE);
export const faturasNow = linkRead("faturasNow", faturasNowDemo, () => NONE);
export const retidosNow = linkRead("retidosNow", retidosNowDemo, () => NONE);
export const contestacoesNow = linkRead("contestacoesNow", contestacoesNowDemo, () => NONE);
export const lowNow = linkRead("lowNow", lowNowDemo, () => NOTHING);
export const movesOfCompany = linkRead("movesOfCompany", movesOfCompanyDemo, () => NOTHING);
export const blocksNow = linkRead("blocksNow", blocksNowDemo, () => NOTHING);
export const confirmTopUp = link("confirmTopUp", confirmTopUpDemo);
export const confirmBill = link("confirmBill", confirmBillDemo);
export const refuseBill = link("refuseBill", refuseBillDemo);
export const refuseTopUp = link("refuseTopUp", refuseTopUpDemo);
export const seeProof = link("seeProof", seeProofDemo);
export const addBalance = link("addBalance", addBalanceDemo);
export const fixBalance = link("fixBalance", fixBalanceDemo);
export const releaseHeld = link("releaseHeld", releaseHeldDemo);
export const cutHeld = link("cutHeld", cutHeldDemo);
export const answerDispute = link("answerDispute", answerDisputeDemo);
export const blockCompany = link("blockCompany", blockCompanyDemo);
export const setInvoice = link("setInvoice", setInvoiceDemo);
