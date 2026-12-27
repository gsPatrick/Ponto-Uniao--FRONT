/**
 * Os Pix das pessoas, no formato de GET /equipe/dinheiro/repasses. A demonstração nasce do volume escolhido em Simular,
 * e o que mudou fica em services/admin/store.js. Início, menu e página de Pix leem daqui: marcar um muda os três.
 */
import { addDays, today } from "@/lib/missions";
import { face } from "@/lib/faces";
import { checkingIds } from "@/services/admin/cadastros";
import { personName, shopName } from "@/services/admin/demo";
import { retidosNow } from "@/services/admin/dinheiro";
import { adminNow, fail, live, record } from "@/services/admin/store";
import { link, linkRead } from "@/services/live/ligar";

const HOUR = 3600000, FEE = 0.02;
const cents = (n) => Math.round(n * 100) / 100;

/** volume: [da semana, antecipações, falharam, parados, feitos]. */
const MIX = { novo: [0, 0, 0, 0, 0], poucos: [1, 0, 0, 0, 3], comum: [29, 3, 1, 0, 46], muitos: [240, 40, 12, 8, 320] };
function make({ volume, em: at }) {
  const [week, early, failed, stuck, paid] = MIX[volume], many = volume === "muitos", list = [];
  const add = (group, i, extra) => {
    const n = list.length, who = group === "pago" ? n % Math.max(1, week) : n, nome = personName(who, many), missoes = 1 + (n % 3);
    const items = Array.from({ length: missoes }, (_, k) => { const hours = 4 + ((n + k) % 3), rate = 17 + ((n + k) % 5); return { id: `g${n}-${k}`, place: shopName((n + k) % 6, many), role: ["Operador de caixa", "Reposição", "Limpeza", "Açougue"][(n + k) % 4], date: addDays(today(), -(extra.ago ?? 0) - 2 - k), start: 8 + k, hours, pay: many && n === 0 && k === 0 ? 9999999.99 : hours * rate }; });
    const bruto = items.reduce((t, x) => t + x.pay, 0), tipo = extra.tipo || "semanal", fee = tipo === "antecipado" ? cents(bruto * FEE) : 0, email = who % 3 === 0;
    list.push({ id: `pix-${n}`, conta: `p${who}`, nome, foto: who % 4 === 1 ? face(nome) : "", tipo, early: tipo === "antecipado", date: addDays(today(), -(extra.ago ?? 0)), situacao: "enviando", motivo: "", total: cents(bruto - fee), fee, missoes, items, pixTipo: email ? "email" : who % 3 === 1 ? "telefone" : "cpf",
      chaveInteira: email ? `${nome.split(" ")[0].toLowerCase().normalize("NFD").replace(/[^a-z]/g, "")}${who}@exemplo.com` : who % 3 === 1 ? `(11) 90000-${String(1000 + who).slice(-4)}` : `000.000.${String(100 + (who % 900))}-00`,
      pedidoEm: new Date(at - (9 + (extra.ago ?? 0) * 24) * HOUR).toISOString(), pagoEm: null, modo: "manual", ...extra, alerta: extra.espera?.motivo === "chave" ? { motivo: "trocada-recente", texto: "A chave Pix mudou há pouco tempo.", trocadaEm: new Date(at - 20 * HOUR).toISOString(), quem: "pessoa", anterior: "•••3308" } : extra.alerta || null, ago: undefined });
  };
  const end = (d) => { const x = new Date(at + d * 24 * HOUR); x.setHours(22, 0, 0, 0); return x.toISOString(); };
  for (let i = 0; i < week; i += 1) add("semana", i, i % 28 === 4 ? { alerta: { motivo: "trocada-recente", texto: "A chave Pix mudou há pouco tempo.", trocadaEm: new Date(at - 30 * HOUR).toISOString(), quem: "pessoa", anterior: "•••4725" } } : {});
  for (let i = 0; i < early; i += 1) add("antes", i, { tipo: "antecipado", ate: end(many ? (i % 4) - 1 : i === early - 1 ? 1 : 0), ...(many && i % 9 === 2 && { alerta: { motivo: "trocada-depois-do-pedido", texto: "A chave Pix mudou depois deste pedido.", trocadaEm: new Date(at - 2 * HOUR).toISOString(), quem: "pessoa", anterior: "•••0912" } }) });
  for (let i = 0; i < failed; i += 1) add("falhou", i, { situacao: "falhou", motivo: i % 2 ? "Conta do recebedor encerrada" : "Chave não encontrada", ago: 1 + i });
  for (let i = 0; i < stuck; i += 1) add("parado", i, { modo: "automatico", espera: { motivo: ["limite", "recusa", "chave"][i % 3], desde: new Date(at - (5 + i) * HOUR).toISOString() } });
  for (let i = 0; i < paid; i += 1) { const ago = 7 * (1 + Math.floor(i / 16)); add("pago", i, { situacao: "pago", tipo: i % 6 === 5 ? "antecipado" : "semanal", ago, pagoEm: new Date(at - ago * 24 * HOUR).toISOString() }); }
  return list;
}
export const maskKey = (v) => (v.includes("@") ? v.replace(/^(.{2}).*(@.*)$/, "$1•••$2") : `•••${v.replace(/\D/g, "").slice(-4)}`);
let born = "", base = [];
/** Os Pix de exemplo, com a chave inteira. Só este arquivo vê. */
const baseOf = (s) => { const key = `${s.volume}${s.dia}${s.em}`; if (born !== key) { base = make(s); born = key; } return base; };
/** Todos os Pix, como estão agora. A chave inteira nunca entra: só showKey a devolve, e a consulta fica registrada. */
const pixNowDemo = live((s) => {
  const now = Date.now(), mine = s.mudou.pix || {}, checking = checkingIds(), held = Object.fromEntries(retidosNow().filter((x) => !x.feito).map((x) => [x.conta, x.valor]));
  // voltou e taxaVoltou: a parte que o banco devolveu e a taxa dela. foi: o Pix antes de qualquer mudança.
  return baseOf(s).map(({ chaveInteira, ...p }) => { const x = { ...p, voltou: 0, taxaVoltou: 0, foi: { total: p.total, fee: p.fee }, emVerificacao: checking.has(p.conta), retido: held[p.conta] || 0, era: p.situacao, chave: maskKey(chaveInteira), ...mine[p.id] }; return { ...x, atrasado: !!x.ate && x.situacao === "enviando" && Date.parse(x.ate) < now }; }).filter((x) => !x.vazio);
});
/** O que a equipe paga: o Pix parado é do pagamento automático, e tem fila própria. */
export const isStuck = (p) => ["limite", "recusa", "chave"].includes(p.espera?.motivo) && p.situacao === "enviando";
export const toDo = (p) => p.situacao === "enviando" && !isStuck(p);

const get = (id) => pixNow().find((p) => p.id === id) || fail("nao-existe", "Este Pix não está mais aqui.", 404);
/** Cada Pix tem a própria linha no registro, como na API. */
const change = (acao, list) => record("pix", acao, list.map(([p, patch, value = p.total]) => ({ id: p.id, nome: p.nome, alvo: p.conta, patch, centavos: Math.round(value * 100) })));
/**
 * Marca como feitos. conferidos: { id: trocadaEm } diz qual troca de chave a pessoa conferiu; se a chave mudou de novo, não vale.
 * Um que não pode não impede os outros. Devolve { feitos, falhas: [{ id, nome, message }] }.
 */
function payPixDemo(ids, conferidos = {}) {
  const ok = [], falhas = [], em = new Date().toISOString();
  for (const id of new Set(ids)) {
    const p = pixNow().find((x) => x.id === id), no = (message) => falhas.push({ id, nome: p?.nome || "", message });
    if (!p) no("Este Pix não está mais aqui.");
    else if (p.situacao !== "enviando") no("Este Pix já mudou de situação.");
    else if (isStuck(p)) no("Este Pix está com o pagamento automático.");
    else if (p.alerta && conferidos[id] !== p.alerta.trocadaEm) no("A chave Pix mudou. Confira antes de marcar.");
    else ok.push([p, { situacao: "pago", pagoEm: em, date: today(), motivo: "" }]);
  }
  if (!ok.length) fail("situacao", falhas[0]?.message || "Nenhum Pix escolhido.");
  change("pix.feito", ok);
  return { feitos: ok.map(([p]) => p.id), falhas };
}
/**
 * O banco devolveu depois de pago: o valor volta para o que a pessoa tem a receber.
 * valor: o total que voltou até agora, somado. Sem ele, voltou tudo. A taxa da antecipação volta na mesma proporção.
 */
function returnedPixDemo(id, motivo, valor) {
  const p = get(id), text = motivo.trim();
  if (p.situacao !== "pago") fail("ainda-nao-pago", "Este Pix ainda não foi marcado como feito.", 409);
  if (text.length < 5) fail("dado-invalido", "Conte o que o banco informou.", 400);
  const total = cents(p.total + p.voltou), fee = cents(p.fee + p.taxaVoltou);
  if (valor !== undefined && !(valor >= 0 && valor <= total)) fail("valor", "O valor é maior que o Pix.");
  if (valor !== undefined && valor < total) {
    const taxaVoltou = cents((fee * valor) / total);
    return change("pix.devolvido", [[p, { total: cents(total - valor), fee: cents(fee - taxaVoltou), voltou: valor, taxaVoltou, motivo: valor ? text : "" }, Math.abs(valor - p.voltou)]]);
  }
  change("pix.devolvido", [[p, { total, fee, voltou: 0, taxaVoltou: 0, situacao: "falhou", motivo: text, pagoEm: null, pedidoEm: new Date().toISOString() }, total]]);
}
/** Volta para a fila com a chave de agora. A taxa da antecipação continua a do pedido. */
function resendPixDemo(id) {
  const p = get(id);
  if (p.situacao !== "falhou") fail("situacao", "Este Pix já voltou para a fila.");
  change("pix.reenviar", [[p, { situacao: "enviando", motivo: "", date: today(), ate: null, espera: null, modo: "manual", pedidoEm: new Date().toISOString() }]]);
}
/** Pix do automático que só esperava a conferência da chave: segue sozinho. Na demonstração, sai na hora. */
function releasePixDemo(id, conferido) {
  const p = get(id);
  if (p.espera?.motivo !== "chave" || p.situacao !== "enviando") fail("situacao", "Este Pix não espera mais a conferência.");
  if (conferido !== p.alerta?.trocadaEm) fail("conferir-chave", "A chave Pix mudou. Confira de novo.", 409);
  change("pix.soltar", [[p, { situacao: "pago", pagoEm: new Date().toISOString(), espera: null }]]);
}
/** Só o dono: tira do automático e passa para a equipe pagar à mão. */
function assumePixDemo(id, senha, motivo) {
  const p = get(id);
  if (!isStuck(p)) fail("situacao", "Este Pix não está parado.");
  if (senha.length < 8) fail("senha-incorreta", "Senha incorreta.");
  if (motivo.trim().length < 5) fail("dado-invalido", "Conte por que você vai pagar à mão.", 400);
  change("pix.assumir", [[p, { modo: "manual", espera: null }]]);
}
/** A chave inteira: só enquanto falta pagar, e cada consulta fica registrada. Quem chama não guarda. */
function showKeyDemo(id) {
  const p = get(id);
  if (p.situacao !== "enviando") fail("situacao", "A chave inteira só aparece enquanto o Pix não foi feito.");
  change("pix.ver-chave", [[p]]);
  const s = adminNow(); return s.mudou.chaves?.[p.conta]?.inteira || baseOf(s).find((x) => x.id === id).chaveInteira; // trocada pela equipe, vale a nova
}

/** O que uma pessoa tem para receber e ainda não saiu. itens: [{ id, name, place, date, hours, valor, preso }]. preso: já está retido. */
const earningsNowDemo = (conta) => ({ loading: false, lost: false, itens: pixNow().filter((p) => p.conta === conta && toDo(p)).flatMap((p) => p.items.map((x) => ({ id: x.id, name: x.role, place: x.place, date: x.date, hours: x.hours, valor: x.pay, preso: false }))) });
/** O valor sai do próximo Pix e fica em Retidos até a equipe decidir. */
function holdEarningDemo(conta, id, motivo) {
  const p = pixNow().find((x) => x.conta === conta && toDo(x) && x.items.some((i) => i.id === id)); if (!p) fail("ja-paga", "Este valor já saiu em um Pix.", 409);
  if (motivo.trim().length < 10) fail("dado-invalido", "Explique em pelo menos 10 letras. A pessoa vai ler.", 400);
  const x = p.items.find((i) => i.id === id), items = p.items.filter((i) => i !== x), { place, role, date, start, hours } = x, em = new Date().toISOString();
  record("retidos", "retido.reter", [{ id: `retido-${id}`, nome: p.nome, alvo: conta, centavos: Math.round(x.pay * 100), detalhe: { motivo }, patch: { novo: true, conta, nome: p.nome, foto: p.foto, valor: x.pay, desconto: 0, item: { place, role, date, start, hours }, motivo, situacao: "analise", texto: "", desde: em, fim: null } }],
    { pix: { [p.id]: { items, missoes: items.length, total: cents(p.total - x.pay), vazio: !items.length } } });
}

const NONE = [];
/* Sem a API, a demonstração acima. Com ela, o que está em services/live/acoes/. */
export const pixNow = linkRead("pixNow", pixNowDemo, () => NONE);
/** Só com a API: os feitos, página por página, os de uma pessoa e um pelo id. Na demonstração, estão em pixNow. */
export const paidNow = linkRead("paidNow", () => null, () => null), pixOf = linkRead("pixOf", () => null, () => null), onePix = linkRead("onePix", () => null, () => null), paidSheet = linkRead("paidSheet", () => null, () => null);
export const earningsNow = linkRead("earningsNow", earningsNowDemo, () => ({ loading: true, lost: false, itens: NONE }));
export const holdEarning = link("holdEarning", holdEarningDemo);
export const payPix = link("payPix", payPixDemo);
export const returnedPix = link("returnedPix", returnedPixDemo);
export const resendPix = link("resendPix", resendPixDemo);
export const releasePix = link("releasePix", releasePixDemo);
export const assumePix = link("assumePix", assumePixDemo);
export const showKey = link("showKey", showKeyDemo);
