/** O que as páginas de dinheiro das empresas e de valores em decisão filtram, ordenam e escrevem. Regras de tela, sem dados. */
import { cell, heads, number } from "@/lib/csv";
import { dayShort, iso, spanText, time } from "@/lib/missions";
import { has } from "@/lib/search";
import { brl } from "@/lib/themes";

const only = (list, query, get) => (query.trim() ? list.filter((x) => has(get(x), query)) : list);
const newest = (get) => (a, b) => (get(b) || "").localeCompare(get(a) || ""), oldest = (get) => (a, b) => (get(a) || "").localeCompare(get(b) || "");
export const dayOf = (at) => dayShort(iso(new Date(at))).toLowerCase().replace(" ", "\u00a0");
export const hourOf = (at) => new Date(at).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
export const total = (list, get) => list.reduce((t, x) => t + Math.round(get(x) * 100), 0) / 100;
export const sheetOf = (names, rows) => `\ufeff${heads(names)}\r\n${rows.map((r) => r.map((v) => (typeof v === "number" ? number(v) : cell(v))).join(";")).join("\r\n")}`;

export const TOPUP_TABS = [["conferir", "Para conferir"], ["esperando", "Esperando"], ["conferidas", "Encerradas"]];
const TOPUP_TAB = { conferencia: "conferir", aguardando: "esperando" };
export const topUpTab = (r) => TOPUP_TAB[r.fase] || "conferidas";
export const TOPUP_KINDS = [["todos", "Todas", () => true], ["certo", "Valor certo", (r) => r.fase === "confirmada"], ["diferente", "Outro valor", (r) => r.fase === "diferente"], ["recusada", "Recusadas", (r) => r.fase === "recusada"], ["vencida", "Venceram", (r) => r.fase === "vencida"]];
/** Quem confirmou o Pix: a Efí, sozinha, ou a equipe, olhando o comprovante e o banco. */
export const isAuto = (r) => r.modo === "automatico";
export const originOf = (r) => (isAuto(r) ? "Automática, pela Efí" : "Manual");
/** O nome do arquivo baixado: "comprovante-mercado-modelo-2026-12-28.pdf". */
export const proofName = (r, file) => `comprovante-${r.nome.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "recarga"}-${iso(new Date(r.informadaEm ?? r.criadaEm))}.${file.name.split(".").pop()}`;
/** Manual e Efí ficam separadas só quando existem as duas. */
export const twoSides = (all) => all.some(isAuto) && !all.every(isAuto);
export const sideOf = (all, side) => (twoSides(all) ? all.filter((r) => isAuto(r) === (side === "efi")) : all);
/** As abas do lado: a Efí confirma sozinha, então nada dela espera conferência. */
export const topUpTabs = (list) => TOPUP_TABS.filter(([id]) => id !== "conferir" || !list.length || !list.every(isAuto) || list.some((r) => topUpTab(r) === "conferir"));
export const topUpKinds = (tab, here) => (tab === "conferidas" ? TOPUP_KINDS.map(([id, name, test]) => [id, name, here.filter(test).length]) : []);
export const PHASE = { conferencia: "Avisou que pagou", aguardando: "Esperando a empresa pagar", confirmada: "Chegou certo", diferente: "Chegou outro valor", recusada: "Recusada", vencida: "Venceu sem pagamento", cancelada: "A empresa cancelou" };
/** O que vale de uma recarga: o que chegou ou, enquanto não chega, o que foi pedido. */
export const topUpValue = (r) => r.recebido ?? r.valor;
export function topUps(all, { tab, kind, query }) {
  const test = TOPUP_KINDS.find(([id]) => id === kind)?.[2];
  return only(all.filter((r) => topUpTab(r) === tab && (!test || test(r))), query, (r) => `${r.nome} ${r.unidade.nome} ${r.empresa.cnpj} ${r.empresa.cnpj.replace(/\D/g, "")}`).sort(tab === "conferidas" ? newest((r) => r.conferidaEm || r.venceEm) : oldest((r) => r.desde));
}
export const topUpSheet = (l) => sheetOf(["Empresa", "Unidade", "CNPJ", "Pedida em", "Situação", "Valor pedido", "Valor que chegou", "Código do Pix", "Motivo", "Como entrou", "Comprovante"], l.map((r) => [r.nome, r.unidade.nome, r.empresa.cnpj, iso(new Date(r.criadaEm)), PHASE[r.fase], r.valor, r.recebido ?? "", r.codigoPix, r.motivo, originOf(r), r.comprovante ? "Sim" : "Não"]));

export const balances = (units, { query }) => only(units, query, (u) => `${u.empresa.nome} ${u.nome} ${u.empresa.cnpj}`).sort((a, b) => a.saldo - b.saldo);
export const balanceSheet = (l) => sheetOf(["Empresa", "Unidade", "CNPJ", "Saldo", "Reservado em missões"], l.map((u) => [u.empresa.nome, u.nome, u.empresa.cnpj, u.saldo, u.reservado]));
export const MOVES = [["todos", "Tudo"], ["entrou", "Entrou", ["recarga", "adicionado", "estorno"]], ["missao", "Missões", ["missao"]], ["devolucao", "Devoluções", ["devolucao"]], ["ajuste", "Correções", ["ajuste"]]];
export const MOVE_NAME = { recarga: "Recarga", adicionado: "Saldo posto pela equipe", estorno: "Voltou para o saldo", missao: "Missão", devolucao: "Cobrança devolvida", ajuste: "Correção" };
export const moveList = (all, kind) => { const kinds = MOVES.find(([id]) => id === kind)?.[2]; return kinds ? all.filter((m) => kinds.includes(m.kind)) : all; };

export const BILL_TABS = [["vencidas", "Vencidas"], ["abertas", "Em aberto"], ["pagas", "Pagas"]];
const BILL_TAB = { vencida: "vencidas", aberta: "abertas", paga: "pagas" };
export const billTab = (f) => BILL_TAB[f.state];
export const bills = (all, { tab, query }) => only(all.filter((f) => billTab(f) === tab), query, (f) => `${f.nome} ${f.name} ${f.empresa.cnpj} ${f.notaFiscal}`).sort(tab === "pagas" ? newest((f) => f.pagaEm) : oldest((f) => f.vencimento));
export const lateDays = (f, day) => Math.max(0, Math.round((new Date(`${day}T00:00`) - new Date(`${f.vencimento}T00:00`)) / 864e5));
export const billSheet = (l) => sheetOf(["Empresa", "CNPJ", "Fatura", "Vencimento", "Total", "Falta pagar", "Paga em", "Nota fiscal"], l.map((f) => [f.nome, f.empresa.cnpj, f.name, f.vencimento, f.total, f.left, f.pagaEm ? iso(new Date(f.pagaEm)) : "", f.notaFiscal]));

export const OPEN_TABS = [["abertos", "Para decidir"], ["fechados", "Decididos"]];
export const HELD_STATE = { analise: "Em análise", contestado: "A pessoa contestou", liberado: "Liberado", descontado: "Com desconto" };
export const jobText = (i) => `${i.role}. ${dayShort(i.date)}${i.start === undefined ? "" : `, ${time(i)}`}${i.hours ? `, ${spanText(i.hours)}` : ""}`;
export const openList = (all, { tab, query, kind }, get, kinds) => only(all.filter((x) => (tab === "fechados") === !!x.feito && (kinds?.find(([id]) => id === kind)?.[2]?.(x) ?? true)), query, get).sort(tab === "fechados" ? newest((x) => x.fim || x.desde) : oldest((x) => x.desde));
export const DISPUTE_KINDS = [["todos", "Todas", () => true], ["ganho", "Da pessoa", (c) => c.tipo === "ganho"], ["fatura", "Da empresa", (c) => c.tipo === "fatura"]];
export const DISPUTE_STATE = { aceita: "Aceita", negada: "Negada", retirada: "Retirada" };

export const gainSheet = (l) => sheetOf(["Empresa", "Missões", "Valor das missões", "Sua taxa"], l.map((e) => [e.nome, String(e.missoes), e.base, e.taxa]));
/** Junta vários meses em um só: Este ano, ou o mês escolhido. */
/** `empresas` null: ainda estão chegando. */
export function joinMonths(months) {
  const list = months.map((m) => ({ ...m, empresas: m.empresas })), coming = list.some((m) => !m.empresas);
  const by = new Map(); for (const m of coming ? [] : list) for (const e of m.empresas) { const x = by.get(e.id) || { ...e, missoes: 0, base: 0, taxa: 0 }; by.set(e.id, { ...x, missoes: x.missoes + e.missoes, base: x.base + e.base, taxa: Math.round((x.taxa + e.taxa) * 100) / 100 }); }
  return { total: total(list, (m) => m.total), missoes: total(list, (m) => m.missoes), antecipacoes: total(list, (m) => m.antecipacoes), quantas: list.reduce((t, m) => t + m.quantas, 0), pedidos: list.reduce((t, m) => t + m.pedidos, 0), empresas: coming ? null : [...by.values()].sort((a, b) => b.taxa - a.taxa) };
}
export const againstText = (now, before) => { if (!before) return ""; const p = Math.round(((now - before) / before) * 100); return p === 0 ? "Igual ao mês anterior" : `${Math.abs(p)}% ${p > 0 ? "a mais" : "a menos"} que no mês anterior, de ${brl(before)}`; };
