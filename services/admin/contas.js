/** Pessoas, empresas e encerramento. Rotas: /contas, /pessoas/:id/chave-pix, /empresas/:id/encerramento. A situação sai das filas e do dinheiro que as outras páginas mostram: nada é contado à parte. */
import { configNow } from "@/services/config";
import { isEmail, isMobile } from "@/lib/validate";
import { alertsOf, bookingsOf, cadastrosNow, checkingIds, setLink } from "@/services/admin/cadastros";
import { sample } from "@/services/admin/demo";
import { cpfOf, jobName, keyOf, numberOf, personAt, shopAt } from "@/services/admin/demoContas";
import { NUMBERS, blocksNow, contestacoesNow, faturasNow, recargasNow, retidosNow, saldosNow } from "@/services/admin/dinheiro";
import { notesNow } from "@/services/admin/atendimento";
import { faltasNow, missoesNow } from "@/services/admin/missoes";
import { maskKey, pixNow } from "@/services/admin/pix";
import { registroNow } from "@/services/admin/registro";
import { adminNow, apply, fail, live, record, waitingOf } from "@/services/admin/store";
import { link, linkRead } from "@/services/live/ligar";

/** Quantas contas o exemplo carrega. Com a API, a lista vem em partes, e a busca procura em todas. */
const LOAD = 600;
const cents = (n) => Math.round(n * 100) / 100, sum = (l, get) => cents(l.reduce((t, x) => t + get(x), 0));
const newOnes = (area) => cadastrosNow().cadastros.concat(cadastrosNow().revisoes).filter((c) => c.entrou && c.area === area).map((c) => numberOf(c.conta));
const withPatch = (s, x) => ({ ...x, ...s.mudou.contas?.[x.id] });

/** Uma pessoa como está agora. */
function person(n, s, seen = {}) {
  const p = withPatch(s, personAt(n, s)), faltas = (seen.faltas || faltasNow()).filter((f) => f.conta === p.id), now = Date.now(), until = faltas.map((f) => f.suspensao?.ate).filter((d) => d && Date.parse(d) > now).sort().at(-1);
  return { ...p, faltas: faltas.length, suspensao: until ? { ate: until } : null, emVerificacao: (seen.checking || checkingIds()).has(p.id) };
}
const pessoasNowDemo = live((s) => { const seen = { faltas: faltasNow(), checking: checkingIds() }, n = Math.min(LOAD, NUMBERS[s.volume].contas[0]); return [...newOnes("autonomo"), ...Array(n).keys()].map((i) => person(i, s, seen)); });
/** Os pedidos para encerrar, crus. O Suporte decide os mesmos: por isso a empresa olha o pedido, e não o contrário. */
const requests = live((s) => apply("contas", sample("encerramentos", s.volume, s.em).map((x, i) => { const e = shopAt(s.volume === "comum" ? i + 4 : i, s); return { ...x, conta: e.id, nome: e.nome, empresa: { id: e.id, nome: e.nome } }; })));
/** Uma empresa como está agora. Bloqueio, saldo e fatura são os das páginas do dinheiro. */
function shop(n, s, seen = {}) {
  const e = withPatch(s, shopAt(n, s)), block = e.situacao === "desativada" || e.situacao === "encerrada" ? null : blocksNow()[e.id], units = (seen.units || saldosNow()).filter((u) => u.empresa.id === e.id), bills = (seen.bills || faturasNow()).filter((f) => f.empresa.id === e.id && f.state !== "paga");
  const asked = requests().find((c) => c.empresa.id === e.id), gone = asked?.feito === "encerrada", closing = asked && !asked.feito ? asked.desde : null;
  return { ...e, ...(gone ? { situacao: "encerrada", motivo: "", origem: null } : block && (block.bloqueada ? { situacao: "bloqueada", origem: block.origem, motivo: block.motivo } : { situacao: "ativa", origem: null, motivo: "" })), modo: units.length ? "saldo" : "fatura", saidaPedidaEm: closing, emVerificacao: (seen.checking || checkingIds()).has(e.id),
    unidades: units.length ? units.map((u, i) => ({ id: u.id, name: u.nome, endereco: e.unidades[i % e.unidades.length].endereco, value: gone ? 0 : u.saldo, reservado: u.reservado })) : e.unidades.map((u) => ({ ...u, value: null })),
    gestores: e.gestores.map((g) => { const asks = (seen.links || cadastrosNow().vinculos).find((v) => v.gestor === g.id && !v.feito); return { ...g, procuracao: g.vinculo === "procurador" ? "ok" : "falta", ...(asks && { vinculo: "", procurador: asks.procurador, procuracao: asks.procuracao }), ...s.mudou.gestores?.[g.id] }; }), vencidas: bills.filter((f) => f.state === "vencida"), abertas: bills };
}
const empresasNowDemo = live((s) => { const seen = { units: saldosNow(), bills: faturasNow(), checking: checkingIds(), links: cadastrosNow().vinculos }, n = Math.min(300, NUMBERS[s.volume].contas[2]); return [...newOnes("empresa"), ...Array(n).keys()].map((i) => shop(i, s, seen)); });
/** Quantas contas existem no total: a lista carregada pode ser só uma parte. */
const totalOfDemo = (area) => NUMBERS[adminNow().volume].contas[area === "empresa" ? 2 : 0] + newOnes(area).length;

/** { fila: [item] }, com os decididos. */
export const contasNow = live(() => ({ encerramentos: requests().map((x) => { if (x.feito) return x; const l = pendingOfDemo(x.empresa.id); return { ...x, pendencias: l, devolver: l.find((p) => p.id === "saldo")?.valor || 0, pagar: l.find((p) => p.id === "fatura")?.valor || 0 }; }) }));
/** O que o Início, o menu, a agenda e o sino contam. */
export const queues = () => waitingOf(linkRead("closingsNow", () => ({ encerramentos: requests() }), () => ({ encerramentos: [] }))());

const need = (id) => (/^[pe]\d+$/.test(id || "") ? id : fail("nao-existe", "Não encontramos esta conta.", 404));
/** A conta por id, mesmo que não esteja na parte carregada da lista. */
const contaOfDemo = (id) => { const n = numberOf(need(id)); return id[0] === "e" ? shop(n, adminNow()) : person(n, adminNow()); };
/** A ficha: tudo o que as outras páginas sabem desta conta. */
function fichaOfDemo(id) {
  const c = contaOfDemo(id), log = registroNow().filter((a) => a.alvo === id);
  if (c.area === "empresa") {
    const missoes = missoesNow().filter((m) => m.empresa.id === id);
    return { ...c, alertas: alertsOf(id), missoes, marcadas: missoes.filter((m) => m.state === "proxima" || m.state === "acontecendo"), faturas: faturasNow().filter((f) => f.empresa.id === id), saldo: c.modo === "saldo" ? sum(c.unidades, (u) => u.value) : null, log };
  }
  const cursos = configNow().apoio.cursos.map((x) => { const how = c.feitos?.[x.id]; return { id: x.id, name: x.name, em: null, origem: how !== undefined ? how : c.funcoes.some((r) => r === x.id || jobName(r) === x.name) ? "curso" : null }; });
  const pix = pixNow().filter((p) => p.conta === id), n = numberOf(id), changed = adminNow().mudou.chaves?.[id], [tipo, inteira] = keyOf(n, c.nome);
  return { ...c, cursos, alertas: alertsOf(id), missoes: bookingsOf(id), pix, naFila: sum(pix.filter((p) => p.situacao === "enviando"), (p) => p.total), voltou: sum(pix.filter((p) => p.situacao === "falhou"), (p) => p.total), retido: sum(retidosNow().filter((r) => r.conta === id && !r.feito), (r) => r.valor), recebido: sum(pix.filter((p) => p.situacao === "pago"), (p) => p.total),
    chave: { tipo: changed?.tipo || tipo, texto: changed?.texto || maskKey(inteira) }, podeTrocarChave: c.situacao === "desativada", listaDeFaltas: faltasNow().filter((f) => f.conta === id), notas: notesNow().filter((a) => a.conta === id && a.quem !== "loja"), log };
}
/** Os dados escondidos da ficha. Cada consulta fica registrada; quem chama não guarda. */
function seeAccountDemo(id) {
  const c = contaOfDemo(id), n = numberOf(id); record("contas", "conta.ver", [{ id, nome: c.nome, alvo: id }]);
  return c.area === "empresa" ? [["CNPJ", c.cnpj], ["Razão social", c.razao], ["E-mail", c.email], ["Telefone", c.telefone], ["CPF de quem assina", cpfOf(n)]] : [["CPF", cpfOf(n)], ["E-mail", c.email], ["Celular", c.celular], ["Chave Pix", adminNow().mudou.chaves?.[id]?.inteira || keyOf(n, c.nome)[1]]];
}

const reason = (t) => { if ((t || "").trim().length < 10) fail("dado-invalido", "Conte o motivo com pelo menos 10 letras.", 400); return t.trim(); };
const change = (acao, c, patch, detalhe, outros) => record("contas", acao, [{ id: c.id, nome: c.nome, alvo: c.id, patch, detalhe }], outros);
/** Não cancela missões marcadas. Na empresa bloqueada, o bloqueio fica guardado. */
function stopAccountDemo(id, motivo) {
  const c = contaOfDemo(id), text = reason(motivo);
  if (c.situacao === "encerrada") fail("encerrada", "Esta empresa foi encerrada."); if (c.situacao === "desativada") fail("ja-esta", "Esta conta já está desativada.", 409);
  change("conta.desativar", c, { situacao: "desativada", motivo: text, origem: null, bloqueioGuardado: c.situacao === "bloqueada" ? { origem: c.origem, motivo: c.motivo } : null }, { motivo: text });
}
function markShirtDemo(id, recebeu) { change(recebeu ? "camiseta.recebida" : "camiseta.nao-recebida", contaOfDemo(id), { camisetaEm: recebeu ? new Date().toISOString() : null }, {}); }
/** Treinamento dado fora de uma turma. */
function markCourseDemo(id, curso, feito) { const c = contaOfDemo(id); change(feito ? "curso.liberar" : "curso.fechar", c, { feitos: { ...c.feitos, [curso]: feito ? "equipe" : null } }, { nome: configNow().apoio.cursos.find((x) => x.id === curso)?.name }); }
/** O bloqueio da equipe volta sempre; o de dívida, só se ainda houver fatura vencida. */
export const blockBack = (c) => (c.bloqueioGuardado && (c.bloqueioGuardado.origem !== "divida" || c.vencidas.length) ? c.bloqueioGuardado : null);
function resumeAccountDemo(id) {
  const c = contaOfDemo(id); if (c.situacao !== "desativada") fail("ja-esta", "Esta conta não está desativada.", 409);
  const kept = c.area === "empresa" && blockBack(c), next = kept ? { situacao: "bloqueada", ...kept } : { situacao: "ativa", motivo: "", origem: null };
  change("conta.reativar", c, { ...next, bloqueioGuardado: null }, kept ? { voltou: "bloqueada" } : {}, c.area === "empresa" ? { bloqueios: { [id]: { bloqueada: !!kept, motivo: kept?.motivo || "", origem: kept?.origem || null } } } : {});
}
/** Bloquear por cima da dívida é aceito: aí, pagar não solta. A página de Faturas lê o mesmo. */
function blockShopDemo(id, bloquear, motivo) {
  const c = contaOfDemo(id), text = reason(motivo);
  if (c.situacao === "desativada" || c.situacao === "encerrada" || (bloquear ? c.situacao === "bloqueada" && c.origem === "equipe" : c.situacao !== "bloqueada")) fail("situacao", "A situação desta empresa mudou. Olhe de novo.", 409);
  record("bloqueios", bloquear ? "empresa.bloquear" : "empresa.liberar", [{ id, nome: c.nome, alvo: id, detalhe: { motivo: text }, patch: { bloqueada: bloquear, motivo: bloquear ? text : "", origem: bloquear ? "equipe" : null } }]);
}
/** tipo: cpf, telefone ou email. O CPF é sempre o do cadastro. Só com a conta desativada. */
function changeKeyDemo(id, { tipo, chave, senha, identidade }) {
  const c = contaOfDemo(id), text = tipo === "cpf" ? cpfOf(numberOf(id)) : (chave || "").trim(); reason(identidade);
  if (c.situacao !== "desativada") fail("conta-ativa", "Esta conta está ativa. A própria pessoa troca a chave.");
  if ((senha || "").length < 8) fail("senha-incorreta", "Senha incorreta.");
  if (!keyOk(tipo, text)) fail("chave-invalida", "Confira a chave. Falta algo nela.", 400);
  const de = fichaOfDemo(id).chave.texto, para = maskKey(text), em = new Date().toISOString(), waiting = pixNow().filter((p) => p.conta === id && p.situacao === "enviando"); if (de === para) fail("ja-esta", "Esta já é a chave da pessoa.", 409);
  change("pix.trocar.equipe", c, {}, { de, para, identidade }, { chaves: { [id]: { tipo, inteira: text, texto: para } }, pix: Object.fromEntries(waiting.map((p) => [p.id, { chave: para, pixTipo: tipo, alerta: { motivo: "trocada-recente", texto: "A chave Pix mudou há pouco tempo.", trocadaEm: em, quem: "equipe", anterior: de } }])) });
}
export const keyOk = (tipo, v) => tipo === "cpf" || (tipo === "email" ? isEmail(v || "") : isMobile(v || ""));

/** O que falta para a empresa encerrar. quem: "empresa" ou "equipe" resolve. */
function pendingOfDemo(id) {
  const f = fichaOfDemo(id), units = new Set(f.unidades.map((u) => u.id));
  return [
    f.marcadas.length > 0 && { id: "missao", texto: "Tem missão marcada ou em andamento", quem: "empresa", quantos: f.marcadas.length },
    f.abertas.length > 0 && { id: "fatura", texto: "Tem fatura em aberto", quem: "empresa", valor: sum(f.abertas, (b) => b.left) },
    recargasNow().some((r) => units.has(r.unidade.id) && r.fase === "conferencia") && { id: "recarga", texto: "Tem recarga esperando a sua conferência", quem: "equipe" },
    contestacoesNow().some((c) => !c.feito && units.has(c.unit)) && { id: "contestacao", texto: "Tem cobrança contestada sem resposta", quem: "equipe" },
    f.emVerificacao && { id: "verificacao", texto: "A conta está em verificação", quem: "equipe" },
    f.saldo > 0 && { id: "saldo", texto: "Tem saldo para devolver", quem: "equipe", valor: f.saldo },
  ].filter(Boolean);
}
const closingOf = (id) => queues().encerramentos.find((x) => x.empresa.id === id);
/** O saldo que a equipe já devolveu por fora. Sem mais nada pendente, a empresa encerra na hora. */
function giveBackDemo(id, comprovante) {
  const f = fichaOfDemo(id), req = closingOf(id) || gone();
  if (!(f.saldo > 0)) fail("valor", "Não há saldo para devolver."); if ((comprovante || "").trim().length < 3) fail("dado-invalido", "Escreva o número do comprovante.", 400);
  const last = pendingOfDemo(id).every((p) => p.id === "saldo"), at = new Date().toISOString();
  record("contas", "empresa.devolver-saldo", [{ id: req.id, nome: f.nome, alvo: id, centavos: Math.round(f.saldo * 100), detalhe: { comprovante }, patch: last ? { feito: "encerrada", mudouEm: at } : { devolvidoEm: at } }],
    { movimentos: Object.fromEntries(f.unidades.filter((u) => u.value > 0).map((u) => [`devolvido-${u.id}`, { novo: true, unit: u.id, kind: "devolvido", value: -u.value, text: "Devolvido no encerramento", by: "Equipe", at }])) });
}
const gone = () => fail("situacao", "Esta empresa não pediu para encerrar.", 409);
const closeAs = (id, acao, feito) => { const req = closingOf(id) || gone(); record("contas", acao, [{ id: req.id, nome: req.nome, alvo: id, patch: { feito, mudouEm: new Date().toISOString() } }]); };
function finishClosingDemo(id) { if (pendingOfDemo(id).length) fail("empresa-com-pendencia", "Ainda falta resolver alguma coisa."); closeAs(id, "empresa.encerrar", "encerrada"); }
const giveUpClosingDemo = (id) => closeAs(id, "empresa.desistir-encerramento", "ficou");
/** Define ou corrige o que um gestor é da empresa. Quem estava na fila de ligação sai dela. */
function linkManagerDemo(id, gestor, vinculo, motivo) {
  const g = contaOfDemo(id).gestores.find((x) => x.id === gestor) || fail("sem-acesso", "Esta pessoa não cuida mais desta empresa."), asks = cadastrosNow().vinculos.find((v) => v.gestor === gestor && !v.feito), text = reason(motivo);
  if (asks) return setLink(asks.id, vinculo, text);
  if (g.vinculo === vinculo) fail("ja-esta", "Esta já é a ligação da pessoa.", 409);
  record("gestores", "empresa.vinculo", [{ id: gestor, nome: g.nome, alvo: id, patch: { vinculo }, detalhe: { para: vinculo, motivo: text } }]);
}

const NONE = [];
/* Sem a API, a demonstração acima. Com ela, o que está em services/live/contas.js. */
export const pessoasNow = linkRead("pessoasNow", pessoasNowDemo, () => NONE);
export const empresasNow = linkRead("empresasNow", empresasNowDemo, () => NONE);
export const totalOf = linkRead("totalOf", totalOfDemo, () => 0);
export const contaOf = linkRead("contaOf", contaOfDemo, () => null);
export const fichaOf = linkRead("fichaOf", fichaOfDemo, () => null);
export const pendingOf = linkRead("pendingOf", pendingOfDemo, () => NONE);
export const seeAccount = link("seeAccount", seeAccountDemo);
export const stopAccount = link("stopAccount", stopAccountDemo);
export const markShirt = link("markShirt", markShirtDemo);
export const markCourse = link("markCourse", markCourseDemo);
export const resumeAccount = link("resumeAccount", resumeAccountDemo);
export const blockShop = link("blockShop", blockShopDemo);
export const changeKey = link("changeKey", changeKeyDemo);
export const giveBack = link("giveBack", giveBackDemo);
export const finishClosing = link("finishClosing", finishClosingDemo);
export const linkManager = link("linkManager", linkManagerDemo);
export const giveUpClosing = link("giveUpClosing", giveUpClosingDemo);
