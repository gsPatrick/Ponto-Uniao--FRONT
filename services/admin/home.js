/** O que o Início do admin mostra, no formato das rotas da API. Tudo que é soma sai dos mesmos itens. Ao ligar a API, só este arquivo muda. */
import { addDays, iso, monthKey, parse, today } from "@/lib/missions";
import * as atendimento from "@/services/admin/atendimento";
import * as cadastros from "@/services/admin/cadastros";
import * as comunidade from "@/services/admin/comunidade";
import * as contas from "@/services/admin/contas";
import * as cursos from "@/services/admin/cursos";
import { volumeOf } from "@/services/admin/demo";
import * as dinheiro from "@/services/admin/dinheiro";
import { NUMBERS, lowNow, moneyNow, shopsOf, topShops } from "@/services/admin/dinheiro";
import * as daMissao from "@/services/admin/missoes";
import { movesOf, openSeats, todayOf } from "@/services/admin/missoes";
import { registroNow } from "@/services/admin/registro";
import { isStuck, pixNow, toDo } from "@/services/admin/pix";
import { linkRead } from "@/services/live/ligar";

export { VOLUMES } from "@/services/admin/demo";
const HOUR = 3600000, SUBJECTS = [dinheiro, cadastros, contas, daMissao, cursos, atendimento, comunidade];
const cents = (n) => Math.round(n * 100) / 100;
export const sum = (list) => list.reduce((t, x) => t + Math.round((x.total || 0) * 100), 0) / 100;
const count = (list) => ({ quantos: list.length, desde: list.length ? list.reduce((a, x) => ((x.desde || x.pedidoEm) < a ? x.desde || x.pedidoEm : a), "9") : null });
const oldest = (a, b) => (a.ate || a.desde || a.pedidoEm || "").localeCompare(b.ate || b.desde || b.pedidoEm || "");

/** Fila com prazo da equipe: o mais perto, e se algum já passou. */
const termIn = (l) => { const own = l.filter((x) => x.responderAte); return own.length ? { ate: own.reduce((a, x) => (x.responderAte < a ? x.responderAte : a), own[0].responderAte), atrasado: own.some((x) => x.atrasado) } : {}; };

function homeOfDemo(which, now = Date.now()) {
  const volume = volumeOf(which), n = NUMBERS[volume], pix = pixNow(), others = Object.assign({}, ...SUBJECTS.map((x) => x.queues())), missoes = todayOf(volume, now);
  const doing = pix.filter(toDo), paid = pix.filter((p) => p.situacao === "pago"), failed = pix.filter((p) => p.situacao === "falhou"), sending = pix.filter((p) => p.situacao === "enviando");
  const itens = { ...others, pixDaSemana: doing.filter((p) => !p.early), antecipacoes: doing.filter((p) => p.early), pixComAlerta: sending.filter((p) => p.alerta), pixComFalha: failed, pixParados: pix.filter(isStuck) };
  Object.values(itens).forEach((l) => l.sort(oldest));
  const filas = Object.fromEntries(Object.entries(itens).map(([id, l]) => [id, { ...count(l), ...((l[0]?.total !== undefined || id.startsWith("pix") || ["antecipacoes", "recargas", "faturasVencidas"].includes(id)) && { total: sum(l) }), ...(id === "antecipacoes" && { ate: l[0]?.ate ?? null, atrasado: !!l[0]?.atrasado }), ...termIn(l) }]));
  // O que mudou na demonstração anda junto: o Pix feito sai do que falta e entra no que saiu.
  const later = paid.filter((p) => p.era !== "pago"), back = pix.filter((p) => p.era === "pago" && p.situacao !== "pago"), semChave = n.semChave.map(([nome, total], i) => ({ conta: `s${i}`, nome, total }));
  const naFila = sum(sending), money = moneyNow(), confirmado = cents(money.liberado + sum(failed) + sum(semChave) + n.futuro + paid.reduce((t, p) => t + p.voltou + p.taxaVoltou, 0)), pessoas = cents(naFila + confirmado + money.retido);
  const { saldo, reservado } = money.empresas, was = pix.filter((p) => p.era === "pago"), diff = (k) => paid.reduce((t, p) => t + p[k], 0) - was.reduce((t, p) => t + p.foi[k], 0), antes = cents(n.antes[0] + diff("fee")), repassado = cents(n.repassado + diff("total"));
  const came = Object.fromEntries(Object.entries(n.entrou).map(([k, v]) => [k, cents(v + (money.entrou[k] || 0))])), entrou = { ...came, total: cents(Object.values(came).reduce((t, x) => t + x, 0)) }, saiu = { total: cents(repassado + n.devolvido), pix: repassado, empresas: n.devolvido }, noCheckin = missoes.filter((m) => m.semCheckin.length);
  const over = missoes.filter((m) => m.state === "encerrada"), dias = movesOf(volume, { missoes: missoes.length, feitas: over.reduce((t, m) => t + m.feitas, 0) }), tops = topShops(volume, n.taxas), feitas = dias.reduce((t, d) => t + d.feitas, 0);
  return {
    periodo: { de: addDays(today(), -29), ate: today() }, itens, filas, missoes,
    hoje: { missoes: missoes.length, acontecendo: missoes.filter((m) => m.state === "acontecendo").length, vagasAbertas: openSeats(daMissao.missoesNow()), semCheckin: { missoes: noCheckin.length, pessoas: noCheckin.reduce((t, m) => t + m.semCheckin.length, 0) } },
    numeros: { feitas, presenca: volume === "novo" ? null : volume === "comum" ? 96 : 100, preenchimento: volume === "novo" ? null : volume === "comum" ? 93 : 100, notaPessoas: n.notas[0], notaLojas: n.notas[1] },
    contas: { autonomos: n.contas[0], autonomosNovos: n.contas[1], empresas: n.contas[2], empresasNovas: n.contas[3] }, porDia: dias,
    tarefasComFalha: volume === "muitos" ? [{ nome: "lembretes", em: new Date(now - HOUR).toISOString(), erro: "tempo esgotado" }] : [],
    semana: { proximo: { dia: addDays(today(), 7), quantos: n.futuro ? Math.max(1, Math.round(n.contas[0] / 34)) : 0, total: n.futuro }, semChave },
    caixa: { empresas: money.empresas, pessoas: { total: pessoas, confirmado, naFila, retido: money.retido }, naoESeu: cents(saldo + reservado + pessoas) },
    conta: { comeco: n.comeco, entrou, saiu, fim: cents(n.comeco + entrou.total - saiu.total) }, baixos: lowNow(),
    ganho: { total: cents(n.taxas + antes), missoes: { taxa: n.taxas, quantas: Math.round(feitas / 2.4) }, antecipacoes: { taxa: antes, quantas: n.antes[1] + later.filter((p) => p.early).length - back.filter((p) => p.early).length }, previsto: { taxa: n.previsto[0], missoes: n.previsto[1] }, empresas: { itens: tops, total: n.empresas } },
    acoes: registroNow().slice(0, 7),
  };
}

/** GET /dinheiro/ganho. O mês de agora é o do Início; os outros, de exemplo, caem um pouco a cada mês para trás. */
function gainOfDemo(which) {
  const volume = volumeOf(which), now = homeOf(volume).ganho, base = { missoes: now.missoes.taxa, antecipacoes: now.antecipacoes.taxa }, back = { novo: 1, poucos: 1, comum: 7, muitos: 12 }[volume], first = parse(`${monthKey(today())}-01`);
  const porMes = Array.from({ length: back }, (_, i) => { const d = new Date(first.getFullYear(), first.getMonth() - i, 1), k = i ? Math.max(0.12, 0.94 - i * 0.11 + (i % 3) * 0.05) : 1; return { mes: monthKey(iso(d)), missoes: cents(base.missoes * k), antecipacoes: cents(base.antecipacoes * k), quantas: Math.max(now.missoes.quantas ? 1 : 0, Math.round(now.missoes.quantas * k)), pedidos: Math.round(now.antecipacoes.quantas * k), previsto: i ? null : now.previsto }; }).reverse();
  return porMes.map((m, i) => ({ ...m, total: cents(m.missoes + m.antecipacoes), empresas: shopsOf(volume, m.missoes, (i + 1) / back) }));
}

const NONE = [], NO_HOME = { filas: {} };
/* Sem a API, a demonstração acima. Com ela, o que está em services/live/acoes/. */
export const homeOf = linkRead("homeOf", homeOfDemo, () => NO_HOME);
export const gainOf = linkRead("gainOf", gainOfDemo, () => NONE);
