/**
 * Tudo o que a equipe faz no painel. Cada função é uma chamada da API, com os mesmos erros. Ligar a API muda só esta pasta.
 * Toda ação grava quem fez e quando, e repetir a mesma ação não faz duas vezes.
 */
import { absenceCost } from "@/lib/equipe/absence";
import { canMark, checkClass } from "@/lib/equipe/classes";
import { isOwnCpf } from "@/lib/equipe/pixKey";
import { fraudLocks, reasonText, refusalOf } from "@/lib/equipe/refusal";
import { cents, dateText, maskKey } from "@/lib/equipe/say";
import { textsOf, wrongKeys } from "@/lib/equipe/texts";
import { withFee } from "@/lib/fee";
import { explain } from "@/lib/problems";
import { act } from "@/services/act";
import { getTrouble } from "@/services/trouble";
import * as live from "@/services/equipe/live";
import { getTeam, nowText, record, WRONG } from "@/services/equipe/store";
import { publishRules } from "@/services/rules";
import { brl } from "@/lib/themes";

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const refuse = (code, message, status = 409, extra) => Object.assign(new Error(message), { code, status, ...extra });
/** O que responde quando outra pessoa mexeu antes. */
const CHANGED = {
  confirmTopUp: ["ja-conferida", "Esta recarga já foi conferida em outra aba."], refuseTopUp: ["recarga-cancelada", "A empresa cancelou esta recarga."], addBalance: ["conta-desativada", "A conta desta empresa foi desativada."], fixBalance: ["valor", "Esta entrada já foi corrigida."],
  payPix: ["ja-pago", "Este Pix já foi marcado como feito."], returnPix: ["situacao", "Este Pix mudou de situação."], resendPix: ["situacao", "Este Pix já foi reenviado."], showKey: ["ja-pago", "Este Pix já foi marcado como feito."],
  publishRules: ["regra-mudou", "Outra pessoa trocou as regras enquanto você editava. Veja o que mudou e salve de novo."],
  undoAbsence: ["situacao", "A falta desta pessoa já foi desfeita."], saveText: ["situacao", "Outra pessoa da equipe mudou este texto."],
  decide: ["ja-decidida", "Este caso já foi decidido."], signup: ["ja-respondido", "Este cadastro já foi respondido."], account: ["situacao", "A situação desta conta já mudou."], answer: ["encerrado", "A pessoa encerrou este pedido."],
  changeKey: ["situacao", "Esta conta voltou a ficar ativa. Agora a própria pessoa troca a chave."], alert: ["situacao", "Outra pessoa da equipe já respondeu esta suspeita."], cancelBooking: ["ja-comecou", "A pessoa já entrou na loja."],
  saveClass: ["situacao", "Outra pessoa da equipe mudou esta turma."], cancelClass: ["situacao", "Esta turma já foi cancelada."], markClass: ["situacao", "Outra pessoa da equipe já fez a chamada desta turma."],
};
/** Como o act das outras áreas, com as recusas do painel. */
export async function teamAct(name, fn, ...args) {
  if (navigator.onLine && getTrouble() === "mudou") { await wait(600); throw refuse(...(CHANGED[name] || ["situacao", "A situação mudou. Veja como ficou."])); }
  return act(name, async () => { await wait(350); return fn(...args); });
}
const now = (id) => getTeam().mudou[id] || {};
const gone = (id) => getTeam().guardados.some((g) => g.id === id);
const shopMoves = (e, unidade, valor, tipo, texto, nota = "") => {
  const m = now(e.id);
  return { [e.id]: { somou: { ...m.somou, [unidade]: cents((m.somou?.[unidade] || 0) + valor) }, novos: [{ id: `mv${Date.now()}`, unidade, tipo, valor, texto, por: "Ponto União", em: nowText(), nota }, ...(m.novos || [])] } };
};

/* Recargas e saldo */
export async function confirmTopUp(r, e, recebido, nota = "") {
  if (gone(r.id) || ["confirmada", "diferente"].includes(now(r.id).fase)) return;
  const change = { fase: recebido === r.valor ? "confirmada" : "diferente", recebido, conferidaEm: nowText(), motivo: "", nota };
  const text = recebido === r.valor ? brl(recebido) : `Pediu ${brl(r.valor)}, chegou ${brl(recebido)}`;
  if (r.vivo) { await live.confirmLive(r, recebido); return record("Recarga confirmada", e.nome, text); }
  record("Recarga confirmada", e.nome, text, { [r.id]: change, ...shopMoves(e, r.unidade, recebido, "recarga", "Pix") });
}
export async function refuseTopUp(r, e, motivo) {
  if (gone(r.id) || now(r.id).fase === "recusada") return;
  const change = { fase: "recusada", motivo, conferidaEm: nowText() };
  if (r.vivo) await live.refuseLive(r, motivo);
  record("Recarga recusada", e.nome, `${brl(r.valor)}. ${motivo}`, r.vivo ? {} : { [r.id]: change });
}
export async function addBalance(e, unidade, valor, motivo, nota) {
  if (e.vivo) await live.addLive(unidade, valor, motivo);
  record("Saldo adicionado", e.nome, `${brl(valor)} em ${unidade}. ${motivo}`, e.vivo ? {} : shopMoves(e, unidade, valor, "recarga", motivo, nota));
}
/** Tira uma entrada lançada errado. Se a empresa já usou o dinheiro, avisa quanto falta e só segue com anyway. */
export async function fixBalance(e, move, valor, motivo, nota, anyway) {
  const saldo = e.unidades.find((u) => u.id === move.unidade)?.saldo || 0;
  if (valor > saldo && !anyway) throw refuse("sem-fundo", `A empresa já usou parte deste saldo em missões. A loja ficaria devendo ${brl(cents(valor - saldo))}.`, 409, { falta: cents(valor - saldo) });
  if (e.vivo) await live.addLive(move.unidade, -valor, motivo);
  record("Saldo corrigido", e.nome, `${brl(-valor)} em ${move.unidade}. ${motivo}`, e.vivo ? {} : shopMoves(e, move.unidade, -valor, "ajuste", motivo, nota));
}

/* Pix para as pessoas */
export function showKey(pix, person) { record("Chave Pix consultada", person.nome, "Para pagar"); }
export function payPix(pix, person, many = false) {
  if (gone(pix.id) || now(pix.id).situacao === "pago") return;
  if (now(pix.id).situacao === "falhou") throw refuse("pix-devolvido", "Este Pix foi devolvido. Reenvie antes de pagar.");
  const change = { situacao: "pago", pagoEm: nowText() };
  if (pix.vivo) live.payLive(pix);
  record(many ? "Pix feito, em lote" : "Pix feito", person.nome, brl(pix.total), pix.vivo ? {} : { [pix.id]: change }, { ...(pix.vivo && { kept: { ...pix, ...change, kind: "repasses", vivo: false } }), ...(pix.taxa && { gain: { taxa: pix.taxa, quantas: 1 } }) });
}
/** Um por vez: um que mudou no caminho não desfaz os outros. Devolve quantos ficaram de fora. */
export function payMany(list, personOf) {
  const left = [];
  list.forEach((p) => { try { payPix(p, personOf(p.pessoa), true); } catch (e) { if (!e.code) throw e; left.push(p.id); } });
  return left;
}
export const returnPix = (pix, person, motivo) => { record("Pix devolvido", person.nome, `${brl(pix.total)}. ${motivo}`, { [pix.id]: { situacao: "falhou", motivo } }); };
export function resendPix(pix, person) {
  if (!person.pix) throw refuse("sem-chave", "A pessoa ainda está sem chave Pix.", 422);
  record("Pix voltou para a fila", person.nome, brl(pix.total), { [pix.id]: { situacao: "enviando", motivo: "" } });
}

/* Casos entre a pessoa e a loja */
export function decide(d, names, certa, motivo) {
  if (gone(d.id) || now(d.id).decisao) throw refuse("ja-decidida", "Este caso já foi decidido.");
  const decisao = { certa, motivo, em: nowText() };
  if (d.vivo) live.decideLive(d, certa, motivo);
  const hours = d.tipo === "horas" && (certa ? d.pediu : d.loja).hours, value = hours ? cents(hours * d.missao.rate) : 0;
  record({ horas: "Horas decididas", negada: "Entrada negada decidida", suspensao: "Suspensão decidida" }[d.tipo], names.pessoa, `${certa ? "A favor da pessoa" : "A favor da loja"}. ${motivo}`,
    d.vivo ? {} : { [d.id]: { decisao } }, { ...(d.vivo && { kept: { ...d, decisao, kind: "disputas", vivo: false } }), ...(value && !d.vivo && { gain: { empresa: d.missao.empresa, quantas: 1, base: value, taxa: cents(withFee(value, d.missao.taxa) - value) } }) });
}

/* Cadastros e contas */
export function answerSignup(c, situacao, extra = {}) {
  if (["aprovado", "recusado"].includes(now(c.id).situacao)) throw refuse("ja-respondido", "Este cadastro já foi respondido.");
  record({ aprovado: "Cadastro aprovado", corrigir: "Correção pedida", recusado: "Cadastro recusado" }[situacao], c.nome, extra.motivo || Object.values(extra.motivos || {}).join(" "), { [c.id]: { situacao, revisao: false, respondidoEm: nowText(), ...extra } });
}
export function setAccount(area, c, on, motivo = "") {
  if (c.vivo && (c.id === live.SHOP || c.id === "voce")) live.accountLive(area, on, motivo);
  // A empresa que parou bloqueada volta bloqueada, com a mesma origem e o mesmo motivo.
  const is = { ...c, ...now(c.id) }, kept = on ? is.guardado : is.situacao === "bloqueada" ? { origem: is.origem || "equipe", motivo: is.motivo } : null;
  record(on ? "Conta reativada" : "Conta desativada", c.nome, motivo, c.vivo && (c.id === live.SHOP || c.id === "voce") ? {}
    : { [c.id]: on ? { situacao: kept ? "bloqueada" : "ativa", origem: kept?.origem || "", motivo: kept?.motivo || "", guardado: null } : { situacao: "desativada", motivo, origem: "", guardado: kept } });
}

/** Bloqueada pela equipe não volta quando a empresa paga a fatura; por dívida, volta sozinha. */
export function blockShop(c, on, motivo = "") {
  if (c.vivo) live.blockLive(on, motivo);
  record(on ? "Empresa bloqueada" : "Empresa liberada", c.nome, motivo, c.vivo ? {} : { [c.id]: { situacao: on ? "bloqueada" : "ativa", origem: on ? "equipe" : "", motivo: on ? motivo : "" } });
}
/** Só para conta desativada: na ativa, a própria pessoa troca. Pix que já saiu não muda, porque o total e a data ficam nele. */
export function changeKey(c, pix, identidade, senha) {
  if ((now(c.id).situacao || c.situacao) !== "desativada") throw refuse(...CHANGED.changeKey);
  if (senha === WRONG) throw refuse("senha-incorreta", "A sua senha não confere. Digite de novo.", 422);
  if (pix.tipo === "cpf" && !isOwnCpf(pix.chave, c.cpf)) throw refuse("chave-de-outro", "Este CPF é de outra pessoa. A chave precisa ser de quem trabalhou.", 422);
  if (c.vivo && c.id === live.ME) live.keyLive(pix);
  record("Chave Pix trocada", c.nome, `De ${maskKey(c.pix)} para ${maskKey(pix)}. ${identidade}`, c.vivo && c.id === live.ME ? {} : { [c.id]: { pix } });
}

/* Suspeitas e reservas */
/** Tira a pessoa de uma missão que ainda não começou: não é falta, o lugar reabre e o valor segue reservado. */
function dropBooking(m, person) {
  const people = now(m.id).pessoas || m.pessoas, one = people.find((p) => p.id === person.id);
  if (!one) return;
  if (m.dentro || one.status === "presente") throw refuse(...CHANGED.cancelBooking);
  if (m.vivo) live.dropLive(m, m.cru);
  record("Reserva cancelada pela equipe", person.nome, `${m.loja}, ${m.date.split("-").reverse().join("/")}`, m.vivo ? {} : { [m.id]: { pessoas: people.filter((p) => p.id !== person.id) } });
}
/** Uma por vez: a que falhar não segura as outras. Devolve as que ficaram, com o motivo. */
export async function cancelBookings(list, person) {
  const left = [];
  for (const m of list) {
    try { await act("cancelBooking", dropBooking, m, person); } catch (e) { left.push({ m, person, why: explain(e).text }); }
  }
  return left;
}
/** others: há outro alerta sem limpar nesta conta, e a trava continua. */
export function answerAlert(a, clean, accept, motivo, others = false) {
  const at = now(a.id).situacao || a.situacao;
  if (at === "limpo" || (!clean && at === "confirmado")) throw refuse(...CHANGED.alert);
  if (clean && accept && a.pedido?.vivo) { if (a.pedido.tipo === "carteira") live.cardLive(a.pedido.funcoes, ""); else live.docLive(a.pedido, true, ""); }
  if (clean && !accept && a.pedido?.vivo && a.pedido.troca && a.pedido.tipo === "carteira") live.cardLive([], "", "envio");
  if (clean && a.trava && a.conta === live.ME && !others) live.lockLive(false);
  record(clean ? "Suspeita limpa" : "Suspeita confirmada", a.nome, `${a.doc}${clean && accept ? ", aceito" : ""}. ${motivo}`, { [a.id]: { situacao: clean ? "limpo" : "confirmado", resposta: motivo } });
}

/* Turmas */
export function saveClass(old, made) {
  const bad = checkClass(made);
  if (bad) throw refuse("dado-invalido", bad, 400);
  if (old && now(old.id).canceled) throw refuse(...CHANGED.cancelClass);
  if (old?.vivo) live.classLive.save({ ...made, id: old.id });
  if (old) return record("Turma editada", old.name, made.name, old.vivo ? {} : { [old.id]: made });
  if (getTeam().tamanho !== "vazio") { live.classLive.save({ ...made, id: `tn${Date.now()}` }); return record("Turma criada", made.name, made.place); }
  record("Turma criada", made.name, made.place, {}, { kept: { ...made, id: `tn${Date.now()}`, kind: "turmas", people: [], canceled: false, reason: "" } });
}
export function cancelClass(t, motivo) {
  if (now(t.id).canceled) throw refuse(...CHANGED.cancelClass);
  if (t.people.some((p) => p.stage === "concluiu")) throw refuse("turma-concluida", "Alguém já concluiu esta turma. Tire a marca antes de cancelar.", 422);
  if (t.vivo) live.classLive.save({ id: t.id, canceled: true, reason: motivo });
  record("Turma cancelada", t.name, motivo, t.vivo ? {} : { [t.id]: { canceled: true, reason: motivo } });
}
/** marks: { [pessoa]: marca ou null }. Tirar "Concluiu" tira a certificação. */
export function markClass(t, marks) {
  if (!canMark(t)) throw refuse("cedo", "Marque a presença depois que a turma começar.", 422);
  if (t.vivo) live.classLive.mark(t.id, marks);
  const people = t.people.map((p) => (p.id in marks ? { ...p, stage: marks[p.id] } : p)), n = (k) => people.filter((p) => p.stage === k).length;
  record("Chamada salva", t.name, `Concluíram: ${n("concluiu")}. Vieram: ${n("presente")}. Faltaram: ${n("faltou")}.`, t.vivo ? {} : { [t.id]: { people } });
}

/* Pedidos */
export function answer(p, name, texto, close = false, anexos = []) {
  const situacao = close ? "encerrado" : "respondido";
  if (p.vivo) live.answerLive(p, texto, situacao, anexos);
  record(close ? "Pedido encerrado" : "Pedido respondido", name, p.assunto, p.vivo ? {} : { [p.id]: { situacao, conversa: [...p.conversa, { de: "suporte", texto, em: nowText(), ...(anexos.length && { anexos }) }] } });
}
const finish = (p, acao, name, resposta) => record(acao, name, resposta || p.assunto, p.vivo ? {} : { [p.id]: { situacao: "encerrado", resposta } }, p.vivo ? { kept: { ...p, situacao: "encerrado", resposta, kind: "pedidos", vivo: false } } : {});
/** Não aceito: { group, id, more, note }. Na suspeita entra um alerta na conta, e a nota fica só na equipe. */
function denied(p, name, bad, rules) {
  if (bad.group !== "fraude") return;
  const reason = refusalOf("fraude", bad.id).name, trava = p.area !== "empresa" && fraudLocks(rules);
  if (trava && p.conta === live.ME) live.lockLive(true);
  record("Suspeita marcada", name, `${p.assunto}. ${reason}. ${bad.note}`, {}, { kept: { id: `al-${p.id}-${Date.now()}`, kind: "alertas", area: p.area, conta: p.conta, nome: name, doc: p.assunto, motivo: reason, nota: bad.note, em: nowText(), trava, situacao: "aberto", resposta: "", pedido: { vivo: !!p.vivo, area: p.area, tipo: p.tipo, troca: !!p.troca, funcoes: p.funcoes || [] } } });
}
export function answerDoc(p, name, bad, rules) {
  const text = bad ? reasonText(bad.group, bad) : "";
  if (p.vivo) live.docLive(p, !bad, text);
  finish(p, bad ? "Documento não aceito" : "Documento aprovado", name, text);
  if (bad) denied(p, name, bad, rules);
}
export function answerCard(p, name, roles, bad, rules) {
  const text = bad ? reasonText(bad.group, bad) : "";
  if (p.vivo) live.cardLive(roles, text, bad?.group);
  finish(p, bad ? "Carteira não aceita" : "Carteira aceita", name, text);
  if (bad) denied(p, name, bad, rules);
}
export function answerValue(p, name, credito, resposta) { if (p.vivo) live.valueLive(p, credito, resposta); finish(p, credito ? "Contestação aceita" : "Contestação negada", name, `${credito ? `${brl(credito)} no próximo Pix. ` : ""}${resposta}`); }

/* Regras */
export async function saveRules(data) {
  const made = await publishRules({ ...data, by: getTeam().quem });
  record("Regras trocadas", `Versão ${made.version}`, data.reason);
  return made;
}

/* Faltas: depois do prazo da loja, só a equipe desfaz. A loja paga de novo mesmo sem saldo, para a pessoa não ficar com a falta por causa do dinheiro. */
export function undoAbsence(m, p, names, motivo) {
  if (now(m.id).pessoas?.find((x) => x.id === p.id && x.status !== "falta")) throw refuse(...CHANGED.undoAbsence);
  if (m.vivo) live.undoAbsenceLive(m.id, p.cru, motivo);
  const cost = absenceCost(m, p), change = m.vivo ? {} : { [m.id]: { pessoas: m.pessoas.map((x) => (x.id === p.id ? { ...x, status: "confirmada", ok: false } : x)) }, ...shopMoves(names.empresa, m.unidade, -cost, "ajuste", `Falta desfeita, ${names.pessoa}`) };
  record("Falta desfeita", names.pessoa, `${names.empresa.nome}. ${motivo}`, change);
}

/* Dúvidas e termos */
const texts = () => getTeam().mudou.textos || {};
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const checkKeys = (value, known) => { const [bad] = wrongKeys(value, known); if (bad) throw refuse("dado-invalido", `${bad} não existe. Corrija antes de salvar.`, 400); };
/** old vazio cria. Procura pelo texto que estava na tela: se outra pessoa mudou, recusa em vez de trocar a pergunta errada. */
export function saveQuestion(kind, old, item, known) {
  checkKeys(item, known);
  const list = textsOf(texts())[kind.id], i = old ? list.findIndex((x) => same(x, old)) : list.length;
  if (i < 0) throw refuse(...CHANGED.saveText);
  record(old ? "Dúvida trocada" : "Dúvida criada", kind.name, item.q, { textos: { [kind.id]: old ? list.with(i, item) : [...list, item] } });
}
export function dropQuestion(kind, old) {
  const list = textsOf(texts())[kind.id], left = list.filter((x) => !same(x, old));
  if (left.length === list.length) throw refuse(...CHANGED.saveText);
  record("Dúvida tirada", kind.name, old.q, { textos: { [kind.id]: left } });
}
export function saveSection(kind, id, part, known) {
  checkKeys(part, known);
  record("Rascunho guardado", kind.name, part.title, { textos: { rascunhos: { ...texts().rascunhos, [`${kind.id}:${id}`]: part } } });
}
export const dropDrafts = () => record("Rascunho descartado", "Termos", "", { textos: { rascunhos: {} } });
export function publishTexts(versao, mudancas) {
  const { rascunho, trabalhar, empresa, ...all } = textsOf(texts());
  record("Termos publicados", `Versão ${versao}`, mudancas.autonomo[0], { textos: { publicado: { ...all, versao, mudancas, data: dateText() }, rascunhos: {} } });
}
