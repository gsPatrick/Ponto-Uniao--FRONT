/** Admin, dinheiro: Pix, retidos, contestações, recargas, saldos, faturas e ganho. Formato em ./index.js. O que cada campo vira está nas fichas, em Maturacao/paginas/admin-*.md. */
import { addDays, monthKey, parse, today, iso } from "@/lib/missions";
import { openFile } from "@/services/live/arquivo";
import { resource } from "@/services/live/espiar";
import { inParts, joined, jobText, listOf, money, shop, since, words } from "@/services/live/painel";

const D = "/equipe/dinheiro", path = (what, id, act) => `${D}/${what}/${encodeURIComponent(id)}${act ? `/${act}` : ""}`;

/* Pix */
/** Os parados do automático já vêm aqui. */
const TODO = listOf(`${D}/repasses?fila=paraFazer`), FAILED = listOf(`${D}/repasses?fila=pixComFalha`), PAID = listOf(`${D}/repasses?situacao=pago`);
const ONE = resource((id) => path("repasses", id), { empty: null });
const jobs = (items) => (Array.isArray(items) ? items : []).map((x, i) => ({ ...x, id: x.id ?? `i${i}`, role: jobText(x), hours: money(x.hours), pay: money(x.pay) }));
/** As missões vêm só quando a folha abre: com cem Pix na lista, seriam centenas sem uso. */
const pix = (p) => ({
  ...p, nome: words(p.nome), foto: words(p.foto), motivo: words(p.motivo), chave: words(p.chave), total: money(p.total), fee: money(p.fee), missoes: money(p.missoes), retido: money(p.retido), voltou: p.situacao === "falhou" ? 0 : money(p.voltou), taxaVoltou: p.situacao === "falhou" ? 0 : money(p.taxaVoltou),
  date: (p.situacao === "falhou" && p.falhouEm && iso(new Date(p.falhouEm))) || p.date || today(), ate: p.ate ?? p.responderAte ?? null, pedidoEm: since(p.pedidoEm), espera: p.espera ?? null, alerta: p.alerta ?? null, era: p.situacao,
  get items() { return jobs(ONE.now(p.id)?.items); },
});
const pixNow = joined([TODO, FAILED, PAID], (...all) => [...new Map(all.flatMap((r) => r.itens).map((p) => [p.id, p])).values()].map(pix));

/* Recargas, saldos e faturas */
const WAIT = listOf(`${D}/recargas?fase=conferencia`), OPEN = listOf(`${D}/recargas?fase=aguardando`), OVER = listOf(`${D}/recargas?fase=encerradas`);
const topUp = (r) => ({ ...r, nome: words(r.empresa?.nome), empresa: shop(r.empresa), unidade: { id: r.unidade?.id ?? "", nome: words(r.unidade?.nome) }, valor: money(r.valor), total: money(r.valor), recebido: r.recebido ?? null, motivo: words(r.motivo), por: words(r.por) || "A empresa", criadaEm: since(r.criadaEm), venceEm: since(r.venceEm), desde: since(r.informadaEm ?? r.criadaEm), comprovante: r.comprovante ?? null });
const recargasNow = joined([WAIT, OPEN, OVER], (...all) => all.flatMap((r) => r.itens).map(topUp));

const UNITS = listOf(`${D}/saldos`), LOWS = resource(`${D}/saldos-baixos?limite=100`, { empty: { minimo: 0, empresas: 0, itens: [], total: 0 } });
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
const HELD = listOf(`${D}/retidos`), FREED = listOf(`${D}/retidos?situacao=fechados`), job = (x) => ({ ...x, place: words(x?.place), role: jobText(x), date: x?.date || today(), start: money(x?.start), hours: money(x?.hours) });
const retidosNow = joined([HELD, FREED], (a, b) => [...a.itens.map((r) => [r, ""]), ...b.itens.map((r) => [r, "sim"])].map(([r, feito]) => ({ ...r, nome: words(r.nome), foto: words(r.foto), item: job(r.item), valor: money(r.valor), desconto: money(r.desconto), motivo: words(r.motivoDeReter || r.motivo), porque: words(r.porque), texto: words(r.texto), desde: since(r.desde), fim: feito ? since(r.fim) : null, ...(feito && { feito }) })));
const ASKED = listOf(`${D}/contestacoes?tipo=todos`), SAID = listOf(`${D}/contestacoes?tipo=todos&situacao=fechadas`);
const contestacoesNow = joined([ASKED, SAID], (a, b) => [...a.itens.map((c) => [c, ""]), ...b.itens.map((c) => [c, "sim"])].map(([c, feito]) => ({ ...c, de: words(c.de), nome: words(c.de), foto: words(c.foto), loja: words(c.tipo === "fatura" ? c.unidade?.nome : c.loja), role: jobText(c), date: c.date || today(), hours: money(c.hours), valor: money(c.valor), motivo: words(c.motivo), texto: words(c.texto), resposta: words(c.resposta), credito: c.credito ?? null, desde: since(c.desde), fim: feito ? since(c.respondidaEm) : null, ...(feito && { feito }) })));

/* Ganho */
const EMPTY_GAIN = { total: 0, missoes: { taxa: 0, quantas: 0 }, antecipacoes: { taxa: 0, quantas: 0 }, previsto: { taxa: 0, missoes: 0 }, porMes: [], empresas: { itens: [], total: 0 } };
export const GAIN = resource(`${D}/ganho`, { empty: EMPTY_GAIN, map: (r) => ({ ...EMPTY_GAIN, ...r }) });
const MONTH = resource((de, ate) => `${D}/ganho?de=${de}&ate=${ate}&limite=100`, { empty: EMPTY_GAIN, map: (r) => ({ ...EMPTY_GAIN, ...r }) });
const lastDay = (mes) => { const d = parse(`${mes}-01`), end = iso(new Date(d.getFullYear(), d.getMonth() + 1, 0)); return end > today() ? today() : end; };
/** Do primeiro mês com ganho até o de agora. Mês sem missão não vem da API: entra com zero, para o gráfico não pular. As empresas são lidas quando a tela pede o mês. */
function gainOf() {
  const g = GAIN.now(), has = Object.fromEntries((g.porMes ?? []).map((m) => [m.mes, m])), now = monthKey(today()), out = [];
  for (let mes = Object.keys(has).sort()[0] ?? now; mes <= now && out.length < 240; mes = monthKey(addDays(`${mes}-28`, 7))) {
    const m = has[mes] ?? {}, own = { mes, missoes: money(m.missoes), antecipacoes: money(m.antecipacoes), quantas: money(m.quantas), pedidos: money(m.pedidos), previsto: mes === now ? g.previsto : null };
    out.push({ ...own, total: money(m.total ?? own.missoes + own.antecipacoes), get empresas() { return own.quantas ? MONTH.now(`${mes}-01`, lastDay(mes)).empresas?.itens ?? [] : []; } });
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
  confirmTopUp: { send: (id, recebido) => ["POST", path("recargas", id, "confirmar"), recebido === undefined ? {} : { recebido }] },
  refuseTopUp: { send: (id, motivo) => ["POST", path("recargas", id, "recusar"), { motivo }] },
  addBalance: { send: (unidade, valor, motivo) => ["POST", path("unidades", unidade, "saldo"), { valor, motivo }] },
  fixBalance: { send: (empresa, id, valor, motivo, mesmoAssim) => ["POST", path("movimentos", id, "corrigir"), { valor, motivo, ...(mesmoAssim && { mesmoAssim: true }) }] },
  confirmBill: { send: (id) => ["POST", path("faturas", id, "confirmar"), {}] },
  refuseBill: { send: (id, motivo) => ["POST", path("faturas", id, "recusar"), { motivo }] },
  setInvoice: { send: (id, numero) => ["PUT", path("faturas", id, "nota-fiscal"), { numero: numero.trim() }] },
  blockCompany: { send: (empresa, bloquear, motivo) => ["POST", path("empresas", empresa.id, "bloqueio"), { bloquear, motivo }] },
  releaseHeld: { send: (id) => ["POST", path("retidos", id, "liberar")] },
  cutHeld: { send: (id, desconto, motivo) => ["POST", path("retidos", id, "descontar"), { desconto, motivo }] },
  answerDispute: { send: (id, { aceitar, credito, resposta }) => ["POST", path("contestacoes", id, "decisao"), aceitar ? { decisao: "aceitar", credito, resposta } : { decisao: "negar", resposta }] },
};
export const fields = [];
export const reads = { pixNow, recargasNow, saldosNow, lowNow, movesOfCompany, faturasNow, blocksNow, retidosNow, contestacoesNow, gainOf };
export const screens = {
  "/admin/pix": [TODO, FAILED, PAID], "/admin/recargas": [WAIT, OPEN, OVER, UNITS], "/admin/saldos": [UNITS, LOWS], "/admin/faturas": BILLS, "/admin/retidos": [HELD, FREED], "/admin/contestacoes": [ASKED, SAID], "/admin/ganho": [GAIN],
};
