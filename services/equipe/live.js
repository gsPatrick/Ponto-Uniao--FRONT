/**
 * O que chega das áreas do autônomo e da empresa deste mesmo aparelho, no formato do painel, e as ações que voltam para elas.
 * É o único arquivo do painel que conhece os outros services. vivo: true marca o que veio de lá.
 */
import { ticketsOf, say } from "@/components/app/Support/tickets";
import { docOf } from "@/components/app/ExtraDoc/docs";
import { ownMissions } from "@/lib/company";
import { addDays, today } from "@/lib/missions";
import { blockedAs, byDebt, FREE, pauseShop, resumeShop } from "@/lib/blocked";
import { phaseOf } from "@/lib/topup";
import { earnings } from "@/lib/worker";
import { mustSave } from "@/services/account";
import { addBalance, confirmTopUp, refuseTopUp } from "@/services/billing";
import { acceptOffer, denyAppeal, editData, endPause, getSnapshot, ME, settleIssue, teamDecides, teamCancelBookings, teamDecidesDenied, teamUndoAbsent } from "@/services/missions";
import { classesOf, leaveAllClasses, markClass, putClass } from "@/services/classes";
import { companyStore, PERSON, workerStore } from "@/services/settings";

export { ME };
export const SHOP = "modelo";
const cents = (n) => Math.round(n * 100) / 100;
const place = (m) => (m.company === SHOP ? SHOP : m.place === "Padaria Exemplo" ? "em1" : "em0");
const who = (id) => (id === ME ? ME : `v-${id}`);
const mission = (m) => ({
  id: m.id, vivo: true, empresa: place(m), unidade: m.unit, role: m.role, date: m.date, start: m.start, hours: m.hours, seats: m.seats, rate: m.rate, taxa: m.taxa ?? 0, cancelada: !!m.canceled, fechada: !!m.settled || m.company !== SHOP, versao: m.ruleVersion,
  pessoas: m.people.map((p) => ({ id: who(p.id), cru: p.id, nome: p.name, status: p.status, ok: p.hoursOk, valor: p.value ?? undefined })),
});
const mail = (nome) => `${nome.split(" ")[0].normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()}@exemplo.com`;

/** Tudo o que as outras áreas têm agora. */
export function readLive(snap, shop, me) {
  const own = ownMissions(snap.missions, shop.unidades), all = snap.missions.map(mission);
  const nome = me.apelido || snap.worker.name || PERSON;
  const crew = new Map();
  snap.missions.forEach((m) => m.people.forEach((p) => p.id !== ME && !p.gone && crew.set(p.id, p.name)));
  const { ready } = earnings(snap);
  const pix = me.pix ? { tipo: me.pixTipo, chave: me.pix } : null;
  const base = { cidade: "Novo Hamburgo", desde: addDays(snap.day, -90), motivo: "", vivo: true };
  const disputa = (m, p, tipo, extra) => ({ id: `${m.id}:${p.id}:${tipo}`, vivo: true, tipo, missao: mission(m), pessoa: who(p.id), alvo: p.id, ...extra });
  const hours = (t) => { const [h, min] = t.split(":").map(Number); return h + min / 60; };
  return {
    pessoas: [
      { ...base, id: ME, nome, email: me.email, celular: me.telefone, cpf: "•••.982.247-••", situacao: me.conta, motivo: me.contaMotivo, nota: snap.worker.rating, feitas: snap.worker.done, faltas: 0, pix, receber: cents(ready), funcoes: [] },
      ...[...crew].map(([id, n]) => ({ ...base, id: who(id), nome: n, email: mail(n), celular: "(51) 90000-0000", cpf: "•••.000.000-••", situacao: "ativa", nota: 4.8, feitas: 12, faltas: 0, pix: { tipo: "email", chave: mail(n) }, receber: 0, funcoes: [] })),
    ],
    empresas: [{ ...base, id: SHOP, nome: shop.nome, razao: shop.razao, cnpj: shop.cnpj, responsavel: shop.gestores[0]?.nome || "", email: shop.email, telefone: shop.telefone, situacao: shop.conta, origem: byDebt(shop) ? "divida" : shop.conta === "bloqueada" ? "equipe" : "", motivo: shop.contaMotivo, missoes: own.length,
      unidades: shop.unidades.map((u) => ({ id: u.id, nome: u.nome, saldo: snap.company.wallet?.[u.id] || 0 })), movimentos: (snap.company.moves || []).map((v) => ({ id: v.id, unidade: v.unit, tipo: v.kind, valor: v.value, texto: v.detail || v.text, por: v.by, em: v.at })) }],
    recargas: (snap.company.recargas || []).map((r) => ({ id: r.id, vivo: true, cru: r, empresa: SHOP, unidade: r.unit, valor: r.valor, fase: phaseOf(r), por: r.informadaPor || r.por, pedidaEm: r.criadaEm, informadaEm: r.informadaEm || "", comprovante: !!r.comprovante, arquivo: r.comprovante?.name, conferidaEm: r.conferidaEm || "", recebido: r.recebido ?? null, motivo: r.motivo || "", versao: r.ruleVersion })),
    repasses: [
      ...(snap.next.items.length ? [{ id: `sem-${snap.next.date}`, vivo: true, pessoa: ME, tipo: "semanal", dia: snap.next.date, itens: snap.next.items, taxa: 0, total: cents(snap.next.items.reduce((t, i) => t + i.pay, 0)), situacao: "enviando", pedidoEm: `${today()}T08:00`, pagoEm: "", motivo: "" }] : []),
      ...(snap.advances || []).filter((a) => a.situacao === "enviando").map((a) => ({ id: a.id, vivo: true, pessoa: ME, tipo: "antecipado", dia: a.date, itens: a.items, taxa: a.fee, total: cents(a.items.reduce((t, i) => t + i.pay, 0) - a.fee), situacao: "enviando", pedidoEm: a.at || `${a.date}T08:00`, ate: a.until, pagoEm: "", motivo: "", versao: a.ruleVersion })),
    ],
    missoes: all,
    turmas: classesOf(me).map((t) => ({ ...t, vivo: true })),
    disputas: [
      ...snap.missions.flatMap((m) => m.people.flatMap((p) => {
        if (p.status === "analise" && p.issue?.stage === "revisao" && p.issue.offer) return [disputa(m, p, "horas", { em: p.issue.on, pediu: { from: hours(p.issue.from), to: hours(p.issue.to), hours: p.issue.hours, texto: p.issue.text || "" }, loja: { from: hours(p.issue.offer.from || p.issue.from), to: hours(p.issue.offer.to), hours: p.issue.offer.hours, texto: "" } })];
        if (p.denied?.stage === "revisao" && !p.denied.decisao) return [disputa(m, p, "negada", { em: p.denied.on, motivo: p.denied.reason, pediu: { texto: p.denied.text || "" }, loja: { texto: "" } })];
        return [];
      })),
      ...(snap.pause?.appeal ? snap.missions.filter((m) => m.id === snap.pause.mission).map((m) => ({ id: `${m.id}:${ME}:suspensao`, vivo: true, tipo: "suspensao", missao: mission(m), pessoa: ME, alvo: ME, em: snap.pause.appeal.on, ate: snap.pause.until, pediu: { motivo: snap.pause.appeal.reason, texto: snap.pause.appeal.text || "" }, loja: { texto: "" } })) : []),
    ],
    pedidos: [[me, "autonomo", ME], [shop, "empresa", SHOP]].flatMap(([s, area, conta]) => [
      ...ticketsOf(s).map((t) => ({ id: `${area}:${t.key}`, vivo: true, cru: t, tipo: t.list === "pedidos" ? "lgpd" : "suporte", area, conta, assunto: t.assunto, texto: t.texto || "", em: t.data, situacao: t.stage, anexos: t.anexos || [], conversa: t.conversa || [] })),
      ...(s.docPedido?.situacao === "analise" ? [{ id: `${area}:doc`, vivo: true, tipo: "documento", area, conta, assunto: docOf(area, s.docPedido.doc).name, texto: "", em: s.docPedido.enviado || today(), situacao: "enviado", conversa: [] }] : []),
    ]).concat(me.carteira?.situacao === "analise" ? [{ id: "autonomo:carteira", vivo: true, tipo: "carteira", area: "autonomo", conta: ME, assunto: "Carteira de trabalho", texto: "", em: me.carteira.enviada, situacao: "enviado", conversa: [], funcoes: me.carteira.funcoes, ...(me.carteira.antes && { troca: { em: me.carteira.antes.em } }) }] : []).concat((me.contestados || []).filter((c) => c.situacao === "analise").map((c) => ({ id: `valor:${c.id}`, vivo: true, tipo: "valor", area: "autonomo", conta: ME, assunto: c.motivo, texto: c.texto, em: c.data, situacao: "enviado", conversa: [], item: { ...c.item, pay: c.item?.pay ?? 0 } }))),
  };
}

const storeOf = (area) => (area === "empresa" ? companyStore : workerStore);
export const confirmLive = ({ id }, recebido) => confirmTopUp(id, recebido);
export const refuseLive = ({ id }, motivo) => refuseTopUp(id, motivo);
/** Entrada ou correção (valor negativo). A empresa lê o motivo. */
export const addLive = addBalance;
/** O Pix feito vira um repasse pago para a pessoa. */
export function payLive(pix) {
  editData((s) => (pix.tipo === "semanal"
    ? { paid: [...s.paid, { date: today(), items: s.next.items }], next: { date: addDays(s.next.date, 7), items: [] } }
    : { advances: s.advances.map((a) => (a.id === pix.id ? { ...a, situacao: "pago", paidOn: today() } : a)) }));
}
export function decideLive(d, certa, motivo) {
  const mine = d.alvo === ME, id = d.missao.id;
  if (d.tipo === "suspensao") return certa ? endPause() : denyAppeal(motivo);
  if (d.tipo === "horas") return mine ? teamDecides(id, certa ? "pessoa" : "loja", motivo) : (certa ? settleIssue : acceptOffer)(id, d.alvo);
  if (mine) return teamDecidesDenied(id, certa, motivo);
  editData((s) => ({ missions: s.missions.map((m) => (m.id === id ? { ...m, people: m.people.map((p) => (p.id === d.alvo ? { ...p, ...(!certa && { status: "falta" }), denied: { ...p.denied, stage: certa ? "certa" : "revisao", decisao: { resultado: certa ? "certa" : "falta", motivo } } } : p)) } : m)) }));
}
export const undoAbsenceLive = (id, person, motivo) => teamUndoAbsent(id, person, motivo);
export const answerLive = ({ area, cru }, texto, situacao, anexos = []) => mustSave(say(storeOf(area), cru, { de: "suporte", texto, ...(anexos.length && { anexos }) }, situacao));
export function docLive({ area }, ok, motivo) {
  const store = storeOf(area), ask = store.get().docPedido;
  mustSave(store.save({ docPedido: ok ? null : { doc: ask.doc, motivo, ate: addDays(today(), 7), recusado: true } }));
}
/** O mesmo formato de services/profile.js. how: "aceita", "envio" (a de antes volta a valer) ou "fraude". Liberar abre o curso no perfil. */
export function cardLive(roles, motivo, how = "aceita") {
  // Na suspeita, a anterior fica guardada: se o alerta for limpo, ela volta.
  const { antes, ...card } = workerStore.get().carteira, back = how === "envio" ? antes?.liberadas || [] : [], open = how === "aceita" ? roles : back;
  mustSave(workerStore.save({ carteira: { ...card, ...(antes && how !== "aceita" && { antes }), situacao: how === "aceita" ? "aceita" : "recusada", aceitas: how === "aceita" ? roles : [], liberadas: open, voltou: back.length > 0, suporte: how === "fraude", motivo } }));
  if (open.length) editData((s) => ({ worker: { ...s.worker, trainings: [...new Set([...s.worker.trainings, ...open])] } }));
}
/** Suspeita marcada ou limpa: a pessoa só lê "em verificação". */
export const lockLive = (verificacao) => mustSave(workerStore.save({ verificacao }));
export const classLive = { save: putClass, mark: markClass };
export const keyLive = ({ tipo, chave }) => mustSave(workerStore.save({ pix: chave, pixTipo: tipo }));
/** O lugar reabre para outra pessoa, e os dois lados são avisados sem o motivo. */
export function dropLive({ id }, who) {
  const [no] = teamCancelBookings([id], who).naoDeu;
  if (no) throw Object.assign(new Error(no.texto), { code: no.motivo, status: 409 });
}
export function valueLive({ id }, credito, resposta) {
  const real = id.replace("valor:", "");
  mustSave(workerStore.save({ contestados: workerStore.get().contestados.map((c) => (c.id === real ? { ...c, situacao: credito ? "aceita" : "negada", credito: credito || null, resposta } : c)) }));
}
export const blockLive = (on, motivo) => mustSave(companyStore.save(on ? blockedAs("equipe", motivo) : FREE));
export function accountLive(area, on, motivo) {
  if (area === "empresa") {
    const { company, day } = getSnapshot(), shop = companyStore.get();
    return mustSave(companyStore.save(on ? resumeShop(shop, company.invoices, day) : pauseShop(shop, motivo)));
  }
  mustSave(storeOf(area).save({ conta: on ? "ativa" : "desativada", contaMotivo: on ? "" : motivo }));
  if (!on) leaveAllClasses();
}
export const liveSnapshot = getSnapshot;
