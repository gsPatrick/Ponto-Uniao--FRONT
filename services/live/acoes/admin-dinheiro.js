/** Admin, dinheiro: Pix, retidos, contestações, recargas, saldos, faturas e ganho. Formato em ./index.js. O que cada campo vira está nas fichas, em Maturacao/paginas/admin-*.md. */
import { addDays, monthKey, parse, today, iso } from "@/lib/missions";
import { openFile } from "@/services/live/arquivo";
import { ODD } from "@/services/live/problemas";
import { resource } from "@/services/live/espiar";
import { dayIn, inParts, joined, jobText, listOf, longOf, money, shop, since, words } from "@/services/live/painel";

const D = "/equipe/dinheiro", path = (what, id, act) => `${D}/${what}/${encodeURIComponent(id)}${act ? `/${act}` : ""}`;

/* Pix */
/** Os parados do automático já vêm aqui. */
const TODO = listOf(`${D}/repasses?fila=paraFazer`), FAILED = listOf(`${D}/repasses?fila=pixComFalha`);
const ONE = resource((id) => path("repasses", id), { empty: null });
const jobs = (items) => (Array.isArray(items) ? items : []).map((x, i) => ({ ...x, id: x.id ?? `i${i}`, role: jobText(x), hours: money(x.hours), pay: money(x.pay) }));
/** As missões vêm só quando a folha abre: com cem Pix na lista, seriam centenas sem uso. */
const pix = (p) => ({
  ...p, nome: words(p.nome), foto: words(p.foto), motivo: words(p.motivo), chave: words(p.chave), total: money(p.total), fee: money(p.fee), missoes: money(p.missoes), retido: money(p.retido), voltou: p.situacao === "falhou" ? 0 : money(p.voltou), taxaVoltou: p.situacao === "falhou" ? 0 : money(p.taxaVoltou),
  date: (p.situacao === "falhou" && dayIn(p.falhouEm) && iso(new Date(p.falhouEm))) || dayIn(p.date) || today(), ate: p.ate ?? p.responderAte ?? null, pedidoEm: since(p.pedidoEm), espera: p.espera ?? null, alerta: p.alerta ?? null, era: p.situacao,
  get items() { return jobs(ONE.now(p.id)?.items); },
});
/** Os feitos são todos os Pix que já saíram: vêm página por página, com o filtro, a busca e as somas feitos pela API. */
const PAID = longOf((q) => `${D}/repasses?situacao=pago&ordem=recentes${q}`, (p) => pix(p)), PAID_KIND = { semana: "&tipo=semanal", antecipacao: "&tipo=antecipado" }, HIS = listOf((id) => `${D}/repasses?situacao=todas&conta=${encodeURIComponent(id)}`);
const paidAsk = (kind, query = "") => `${PAID_KIND[kind] ?? ""}${query.trim() ? `&busca=${encodeURIComponent(query.trim())}` : ""}`;
const paidNow = (kind, query) => { const all = PAID.now(""), r = PAID.now(paidAsk(kind, query)); return all && r && { itens: r.itens, soma: money(r.soma), taxas: money(r.taxas), pessoas: money(r.pessoas), quantos: { todos: money(all.total), antecipacao: money(all.antecipados), semana: money(all.total) - money(all.antecipados) } }; };
/** Todos os Pix da pessoa, e um só pelo id: o que está aberto pode não estar na página. */
const pixOf = (conta) => HIS.now(conta).itens.map(pix), onePix = (id) => { const p = PAID.known(id) ?? ONE.now(id); return p?.id ? (p.era ? p : pix(p)) : null; };
const pixNow = joined([TODO, FAILED], (...all) => [...new Map(all.flatMap((r) => r.itens).map((p) => [p.id, p])).values()].map(pix));

/* Recargas, saldos e faturas */
const WAIT = listOf(`${D}/recargas?fase=conferencia`), OPEN = listOf(`${D}/recargas?fase=aguardando`), OVER = listOf(`${D}/recargas?fase=encerradas`);
const topUp = (r) => ({ ...r, nome: words(r.empresa?.nome), empresa: shop(r.empresa), unidade: { id: r.unidade?.id ?? "", nome: words(r.unidade?.nome) }, valor: money(r.valor), total: money(r.valor), recebido: r.recebido ?? null, codigoPix: words(r.codigoPix), motivo: words(r.motivo), por: words(r.por) || "A empresa", criadaEm: since(r.criadaEm), venceEm: since(r.venceEm), desde: since(r.informadaEm ?? r.criadaEm), comprovante: r.comprovante ?? null, conferidaEm: r.conferidaEm ?? r.pagaEm ?? null });
const recargasNow = joined([WAIT, OPEN, OVER], (...all) => all.flatMap((r) => r.itens).map(topUp));

const UNITS = listOf(`${D}/saldos`), LOWS = resource(`${D}/saldos-baixos?limite=100`, { empty: { minimo: 0, empresas: 0, itens: [], total: 0 }, all: true });
const saldosNow = joined([UNITS], (r) => r.itens.map((x) => ({ id: x.unidade?.id ?? "", nome: words(x.unidade?.nome), empresa: shop(x.empresa), saldo: money(x.saldo), reservado: money(x.reservado), recarga: x.recarga ?? null })));
const lowNow = joined([LOWS], (r) => ({ ...r, minimo: money(r.minimo), total: money(r.total), itens: (r.itens ?? []).map((x) => ({ ...x, empresa: shop(x.empresa), unidade: { id: x.unidade?.id ?? "", nome: words(x.unidade?.nome) }, saldo: money(x.saldo), reservado: money(x.reservado), recarga: x.recarga ?? null })) }));
const MOVES = resource((id) => `${D}/empresas/${encodeURIComponent(id)}/movimentos?limite=100`, { empty: { itens: [], unidades: [] }, all: true });
const KIND = { equipe: "adicionado", contestacao: "devolucao" };
const movesOfCompany = (id) => { const r = MOVES.now(id); return { ...r, itens: r.itens.map((m) => ({ ...m, kind: KIND[m.origem] || m.kind, text: words(m.text), value: money(m.value), at: since(m.at) })) }; };

const LATE = listOf(`${D}/faturas`), DUE = listOf(`${D}/faturas?situacao=emDia`), DONE = listOf(`${D}/faturas?situacao=paga`), BILLS = [LATE, DUE, DONE];
const bill = (f) => ({ ...f, nome: words(f.empresa?.nome), empresa: shop(f.empresa), name: `Fatura de ${words(f.name).toLowerCase()}`, total: money(f.total), left: money(f.falta), notaFiscal: words(f.notaFiscal), vencimento: f.vencimento || today() });
const faturasNow = joined(BILLS, (...all) => all.flatMap((r) => r.itens).map(bill));
const blocksNow = joined(BILLS, (...all) => Object.fromEntries(all.flatMap((r) => r.itens).filter((f) => f.empresa?.id && f.bloqueio).map((f) => [f.empresa.id, { ...f.bloqueio, motivo: words(f.bloqueio.motivo) }])));

/* Retidos e contestações */
const NONE_EARNED = { itens: [] };
const HELD = listOf(`${D}/retidos`), FREED = listOf(`${D}/retidos?situacao=fechados`), job = (x) => ({ ...x, place: words(x?.place), role: jobText(x), date: dayIn(x?.date) || today(), start: money(x?.start), hours: money(x?.hours) });
const retidosNow = joined([HELD, FREED], (a, b) => [...a.itens.map((r) => [r, ""]), ...b.itens.map((r) => [r, "sim"])].map(([r, feito]) => ({ ...r, nome: words(r.nome), foto: words(r.foto), item: job(r.item), valor: money(r.valor), desconto: money(r.desconto), motivo: words(r.motivoDeReter || r.motivo), porque: words(r.porque), texto: words(r.texto), desde: since(r.desde), fim: feito ? since(r.fim) : null, ...(feito && { feito }) })));
const ASKED = listOf(`${D}/contestacoes?tipo=todos`), SAID = listOf(`${D}/contestacoes?tipo=todos&situacao=fechadas`);
const contestacoesNow = joined([ASKED, SAID], (a, b) => [...a.itens.map((c) => [c, ""]), ...b.itens.map((c) => [c, "sim"])].map(([c, feito]) => ({ ...c, de: words(c.de), nome: words(c.de), foto: words(c.foto), loja: words(c.tipo === "fatura" ? c.unidade?.nome : c.loja), role: jobText(c), date: dayIn(c.date) || today(), hours: money(c.hours), valor: money(c.valor), motivo: words(c.motivo), texto: words(c.texto), resposta: words(c.resposta), credito: c.credito ?? null, desde: since(c.desde), fim: feito ? since(c.respondidaEm) : null, ...(feito && { feito }) })));

/** Os ganhos de uma pessoa que ainda não saíram em Pix. */
const EARNS = resource((conta) => `${D}/ganhos?conta=${encodeURIComponent(conta)}&limite=100`, { empty: NONE_EARNED, all: true });
const earningsNow = (conta) => { const s = EARNS.state(conta); return { loading: s.loading, lost: !!s.error && !s.value.itens.length, itens: (s.value.itens ?? []).filter((g) => g?.ganho && !g.pix).map((g) => ({ id: g.ganho, name: jobText(g), place: words(g.place), date: dayIn(g.date) || today(), hours: money(g.hours), valor: money(g.pay), preso: !!g.retido })) }; };

/* Ganho */
const EMPTY_GAIN = { total: 0, missoes: { taxa: 0, quantas: 0 }, antecipacoes: { taxa: 0, quantas: 0 }, previsto: { taxa: 0, missoes: 0 }, porMes: [], empresas: { itens: [], total: 0 } };
const nums = (o, keys) => ({ ...o, ...Object.fromEntries(keys.map((k) => [k, money(o?.[k])])) });
function gain(r) {
  if (r?.total === undefined && r?.missoes === undefined) throw Object.assign(new Error("Não deu certo. Tente de novo."), { code: "resposta-invalida" });
  const rows = (v) => (Array.isArray(v) ? v.filter(Boolean) : []);
  return { ...r, total: money(r.total), missoes: nums(r.missoes, ["taxa", "quantas"]), antecipacoes: nums(r.antecipacoes, ["taxa", "quantas"]), previsto: nums(r.previsto, ["taxa", "missoes"]), porMes: rows(r.porMes), ...(r.historico && { historico: rows(r.historico) }), empresas: { ...nums(r.empresas, ["total"]), itens: rows(r.empresas?.itens).map((e) => ({ ...nums(e, ["taxa", "missoes", "base"]), nome: words(e.nome) || "Sem nome" })) } };
}
export const GAIN = resource(`${D}/ganho`, { empty: EMPTY_GAIN, map: gain });
/** `porMes` é só do período, e o período é o mês de agora: os meses de antes vêm em `historico`. */
const HISTORY = resource(`${D}/ganho?historico=sim`, { empty: EMPTY_GAIN, map: gain });
const MONTH = resource((de, ate, from) => `${D}/ganho?de=${de}&ate=${ate}&limite=100${from ? `&cursor=${from}` : ""}`, { map: gain });
/** As empresas do mês, de 100 em 100, até a última. null enquanto falta alguma parte: metade da lista não vira número na tela nem planilha. */
function shopsOf(mes) {
  const ask = (from) => MONTH.now(`${mes}-01`, lastDay(mes), from)?.empresas, first = ask(0); if (!first) return null;
  const rest = Array.from({ length: Math.max(0, Math.ceil(first.total / 100) - 1) }, (_, i) => ask((i + 1) * 100));
  return rest.every(Boolean) ? [first, ...rest].flatMap((p) => p.itens) : null;
}
const lastDay = (mes) => { const d = parse(`${mes}-01`), end = iso(new Date(d.getFullYear(), d.getMonth() + 1, 0)); return end > today() ? today() : end; };
/** Do primeiro mês com ganho até o de agora. Mês sem missão não vem da API: entra com zero, para o gráfico não pular. As empresas são lidas quando a tela pede o mês. */
function gainOf() {
  const g = HISTORY.now(), has = Object.fromEntries((g.historico ?? g.porMes ?? []).filter((m) => m?.mes).map((m) => [m.mes, m])), now = monthKey(today()), out = [];
  for (let mes = Object.keys(has).sort()[0] ?? now; mes <= now && out.length < 240; mes = monthKey(addDays(`${mes}-28`, 7))) {
    const m = has[mes] ?? {}, own = { mes, missoes: money(m.missoes), antecipacoes: money(m.antecipacoes), quantas: money(m.quantas), pedidos: money(m.pedidos), previsto: mes === now ? g.previsto : null };
    out.push({ ...own, total: money(m.total ?? own.missoes + own.antecipacoes), get empresas() { return own.quantas ? shopsOf(mes) : []; } });
  }
  return out;
}

export default {
  payPix: { run: (call, ids, checked = {}) => { const names = Object.fromEntries(pixNow().map((p) => [p.id, p.nome])); return inParts([...new Set(ids)], (part) => call("POST", `${D}/repasses/feitos`, { ids: part, conferidos: part.filter((id) => checked[id]).map((id) => ({ id, conferido: checked[id] })) })).then((r) => ({ ...r, falhas: r.falhas.map((f) => ({ ...f, nome: names[f.id] ?? "", message: words(f.texto) })) })); } },
  showKey: { send: (id) => ["POST", path("repasses", id, "chave")], back: (r) => words(r?.chave), refresh: false },
  returnedPix: { send: (id, motivo, valor) => ["POST", path("repasses", id, "devolvido"), { motivo: motivo.trim(), ...(valor !== undefined && { valor }) }] },
  resendPix: { send: (id) => ["POST", path("repasses", id, "reenviar")] },
  releasePix: { send: (id, conferido) => ["POST", path("repasses", id, "soltar"), { conferido }] },
  assumePix: { send: (id, senha, motivo) => ["POST", path("repasses", id, "assumir"), { senha, motivo: motivo.trim() }] },
  /** O arquivo, só na memória. Abrir fica registrado na API. */
  seeProof: { refresh: false, run: (call, id) => openFile(`/api/v1${path("recargas", id, "comprovante")}`, "Comprovante") },
  confirmTopUp: { send: (id, recebido, codigoPix) => ["POST", path("recargas", id, "confirmar"), { ...(recebido !== undefined && { recebido }), ...(codigoPix && { codigoPix }) }] },
  refuseTopUp: { send: (id, motivo) => ["POST", path("recargas", id, "recusar"), { motivo }] },
  addBalance: { send: (unidade, valor, motivo) => ["POST", path("unidades", unidade, "saldo"), { valor, motivo }] },
  fixBalance: { send: (empresa, id, valor, motivo, mesmoAssim) => ["POST", path("movimentos", id, "corrigir"), { valor, motivo, ...(mesmoAssim && { mesmoAssim: true }) }] },
  confirmBill: { send: (id) => ["POST", path("faturas", id, "confirmar"), {}] },
  refuseBill: { send: (id, motivo) => ["POST", path("faturas", id, "recusar"), { motivo }] },
  setInvoice: { send: (id, numero) => ["PUT", path("faturas", id, "nota-fiscal"), { numero: numero.trim() }] },
  blockCompany: { send: (empresa, bloquear, motivo) => ["POST", path("empresas", empresa.id, "bloqueio"), { bloquear, motivo }] },
  holdEarning: { send: (_, id, motivo) => ["POST", path("ganhos", id, "reter"), { motivo: motivo.trim() }] },
  releaseHeld: { send: (id) => ["POST", path("retidos", id, "liberar")] },
  cutHeld: { send: (id, desconto, motivo) => ["POST", path("retidos", id, "descontar"), { desconto, motivo }] },
  answerDispute: { send: (id, { aceitar, credito, resposta }) => ["POST", path("contestacoes", id, "decisao"), aceitar ? { decisao: "aceitar", credito, resposta } : { decisao: "negar", resposta }] },
};
export const fields = [];
export const reads = { pixNow, paidNow, pixOf, onePix, paidSheet: (kind, query) => PAID.all(paidAsk(kind, query)), recargasNow, saldosNow, lowNow, movesOfCompany, faturasNow, blocksNow, retidosNow, contestacoesNow, gainOf, earningsNow };
export const screens = {
  "/admin/pix": [TODO, FAILED, { state: () => PAID.state("") }], "/admin/recargas": [WAIT, OPEN, OVER, UNITS, ODD], "/admin/saldos": [UNITS, LOWS], "/admin/faturas": BILLS, "/admin/retidos": [HELD, FREED], "/admin/contestacoes": [ASKED, SAID], "/admin/ganho": [HISTORY],
};
