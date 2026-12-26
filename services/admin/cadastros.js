/** Cadastros, documentos, carteiras, verificação e ligação de gestores. Rotas: /cadastros, /documentos, /carteiras, /alertas, /vinculos. */
import { addDays, dayShort, iso, today } from "@/lib/missions";
import { FRAUD_BLOCKS_ACCOUNT, FRAUD_BLOCKS_COMPANY, PROXY_NEEDS_PAPER } from "@/lib/rules";
import { sample } from "@/services/admin/demo";
import { JOBS, addressOf, bookingsAt, cpfOf, jobName, numberOf, personAt, shopAt } from "@/services/admin/demoContas";
import { adminNow, apply, fail, live, record, waitingOf } from "@/services/admin/store";
import { link, linkRead } from "@/services/live/ligar";

const DAY = 864e5, NEW = 900, NEW_SHOP = 400, back = (s, d) => new Date(s.em - d * DAY).toISOString();
export const SIGNUP_DOCS = { autonomo: [["frente", "Documento, frente"], ["verso", "Documento, verso"], ["selfie", "Selfie"], ["endereco", "Comprovante de endereço"]], empresa: [["contrato", "Contrato social"], ["responsavel", "Documento do responsável"], ["procuracao", "Procuração"]] };
/** Quem pede para entrar ainda não é conta: números altos, para não se misturar com quem já trabalha. Uma em cada cinco é empresa. */
function signup(x, i, s, more) {
  const shop = i % 5 === 1, who = shop ? shopAt(NEW_SHOP + i, s) : personAt(NEW + i * 3 + (more ? 1500 : 0), s), proxy = shop && i % 10 === 6;
  return { ...x, area: who.area, conta: who.id, nome: who.nome, empresa: shop, foto: who.foto, cidade: who.cidade, docs: SIGNUP_DOCS[who.area].filter(([id]) => id !== "procuracao" || proxy), procurador: proxy, funcoes: who.funcoes || [], ...more };
}
const DOCS = [["identidade", "Documento com foto"], ["endereco", "Comprovante de endereço"], ["contrato-social", "Contrato social"], ["alimentos", "Curso de manipulação de alimentos"], ["procuracao", "Procuração"]];
const shopDoc = (id) => ["contrato-social", "procuracao"].includes(id);
function paper(x, i, s) {
  const [doc, name] = DOCS[i % 5], shop = shopDoc(doc), e = shop && shopAt((i * 2) % (s.volume === "muitos" ? 200 : 20), s);
  return { ...x, tipo: "documento", doc, name, area: shop ? "empresa" : "autonomo", ...(shop ? { conta: e.gestores[0].id, empresa: e.id, nome: e.nome, foto: "", quem: e.responsavel } : { empresa: false, foto: personAt(numberOf(x.conta), s).foto }), anterior: i % 2 === 0 ? { em: back(s, 210) } : null };
}
const card = (x, i, s) => { const p = personAt(numberOf(x.conta), s); return { ...x, tipo: "carteira", doc: "carteira", name: "Carteira de trabalho", area: "autonomo", foto: p.foto, funcoes: [...new Set([p.funcoes[0], JOBS[(p.n + 1) % 6][0]])], aceitas: [], anterior: i % 3 === 1 ? { em: back(s, 120), funcoes: [p.funcoes[0]] } : null }; };
const NOTES = ["As datas não batem", "A imagem parece montada", "É o documento de outra pessoa"];
function alert(x, i, s) {
  const shop = i % 5 === 4, e = shop && shopAt(i % 200, s);
  return { ...x, area: shop ? "empresa" : "autonomo", ...(shop ? { conta: e.gestores[0].id, empresa: e.id, nome: e.nome, foto: "" } : { empresa: null, foto: personAt(numberOf(x.conta), s).foto }), origem: shop || i % 2 ? "documento" : "carteira", doc: shop ? "contrato-social" : i % 2 ? "identidade" : "carteira", docNome: shop ? "Contrato social" : i % 2 ? "Documento com foto" : "Carteira de trabalho", funcoes: shop || i % 2 ? [] : personAt(numberOf(x.conta), s).funcoes,
    nota: NOTES[i % 3], situacao: "aberto", trava: true, anterior: i % 2 ? { em: back(s, 160) } : null, abertoPor: "admin@exemplo.com", abertoEm: x.desde };
}
const tie = (x, i, s) => { const e = shopAt(s.volume === "comum" ? i + 3 : i % 200, s), g = e.gestores[0]; return { ...x, conta: g.id, gestor: g.id, nome: g.nome, email: g.email, papel: g.papel, empresa: { id: e.id, nome: e.nome }, vinculo: "", procurador: i % 3 === 0, procuracao: ["falta", "analise", "ok", "suporte"][i % 4] }; };
/** O que já foi decidido antes da demonstração começar, para as abas de histórico. */
const PAST = { novo: 0, poucos: 5, comum: 18, muitos: 160 };
function past(id, s) {
  const n = PAST[s.volume], row = (i) => ({ id: `${id}-antes-${i}`, desde: back(s, 3 + i * 1.7), decididoEm: back(s, 2 + i * 1.7) });
  if (id === "cadastros") return Array.from({ length: n }, (_, i) => { const p = personAt(i, s), no = s.volume !== "poucos" && i % 6 === 4; return no ? signup(row(i), i * 5, s, i % 12 === 4 ? { feito: "corrigir", corrigir: ["selfie"], motivo: "Selfie: não dá para ler" } : { feito: "recusado", motivo: "O documento é de outra pessoa" }) : { ...signup(row(i), 0, s), conta: p.id, nome: p.nome, foto: p.foto, cidade: p.cidade, funcoes: p.funcoes, feito: "aprovado" }; });
  if (id === "documentos") return Array.from({ length: Math.ceil(n / 2) }, (_, i) => ({ ...paper({ ...row(i), conta: `p${i * 4 + 1}`, nome: personAt(i * 4 + 1, s).nome }, i, s), feito: i % 4 === 3 ? "recusado" : "aprovado", ...(i % 4 === 3 && { motivo: "Não dá para ler" }) }));
  if (id === "alertas" && n > 10) return [30, 45].map((k, i) => ({ ...alert({ ...row(i + 2), conta: `p${k}`, nome: personAt(k, s).nome }, 0, s), feito: i ? "confirmado" : "limpo", situacao: i ? "confirmado" : "limpo", decisaoNota: i ? "Não respondeu ao nosso contato" : "Mostrou o documento original" }));
  return [];
}
const MAKE = { cadastros: signup, revisoes: (x, i, s) => signup(x, i, s, { revisao: true, motivo: "Os dados não batem com o documento" }), documentos: paper, carteiras: card, alertas: alert, vinculos: tie };
/** Alerta novo entra como item a mais: por isso cada fila que cresce tem o próprio assunto. */
const AREA = { alertas: "alertas" };
/** { fila: [item] }, com os decididos. */
const cadastrosNowDemo = live((s) => Object.fromEntries(Object.entries(MAKE).map(([id, make]) => [id, apply(AREA[id] || "cadastros", [...sample(id, s.volume, s.em).map((x, i) => make(x, i, s)), ...past(id, s)])])));
/** O que o Início, o menu, a agenda e o sino contam. */
export const queues = () => waitingOf(cadastrosNow());

/** Alertas que ainda seguram a conta. Confirmar não solta; só limpar. */
const holding = () => cadastrosNow().alertas.filter((a) => a.situacao !== "limpo");
const ownerOf = (a) => a.empresa || a.conta;
/** Quem está em verificação agora: ids de pessoas e de empresas. */
const checkingIdsDemo = () => new Set(holding().filter((a) => a.trava).map(ownerOf));
/** Quantos outros alertas seguram a mesma conta. */
const othersOfDemo = (a) => holding().filter((x) => x.id !== a.id && x.trava && ownerOf(x) === ownerOf(a)).length;
const alertsOfDemo = (id) => cadastrosNow().alertas.filter((a) => ownerOf(a) === id);
const papersForDemo = (id) => [...cadastrosNow().documentos, ...cadastrosNow().carteiras].filter((d) => (d.empresa || d.conta) === id);
/** O que a regra de agora faz com quem fica sob suspeita. */
export const locksNow = (area) => (area === "empresa" ? FRAUD_BLOCKS_COMPANY : FRAUD_BLOCKS_ACCOUNT);
/** As missões marcadas, sem as que a equipe cancelou. */
function bookingsOfDemo(conta) {
  if (!/^p\d+$/.test(conta)) return { agora: [], futuras: [] };
  const gone = adminNow().mudou.reservas || {}, { agora, futuras } = bookingsAt(numberOf(conta), adminNow());
  return { agora, futuras: futuras.filter((r) => !gone[r.id]) };
}

const now = () => new Date().toISOString(), all = () => { const c = cadastrosNow(); return [...c.cadastros, ...c.revisoes, ...c.documentos, ...c.carteiras, ...c.alertas, ...c.vinculos]; };
function open(id) {
  const x = all().find((y) => y.id === id) || fail("nao-existe", "Este item não está mais aqui.", 404);
  if (x.feito) fail("ja-decidido", "Outra pessoa da equipe já decidiu.", 409);
  return x;
}
const who = (x) => x.empresa?.id || x.empresa || x.conta, needText = (t, min = 10) => { if ((t || "").trim().length < min) fail("dado-invalido", `Conte em pelo menos ${min} letras.`, 400); };
const settle = (acao, x, patch, detalhe, outros) => record("cadastros", acao, [{ id: x.id, nome: x.nome, alvo: who(x), patch: { decididoEm: now(), ...patch }, detalhe }], outros);

/** Os dados completos de um cadastro e dos arquivos. Cada consulta fica registrada; quem chama não guarda. */
function seeSignupDemo(id) {
  const x = all().find((y) => y.id === id) || fail("nao-existe", "Este cadastro não está mais aqui.", 404);
  record("cadastros", "cadastro.ver", [{ id, nome: x.nome, alvo: x.conta }]);
  return privateOf(x);
}
function privateOfDemo(x) {
  const s = adminNow(), n = numberOf(x.conta);
  if (x.area === "empresa") { const e = shopAt(n, s); return [["Razão social", e.razao], ["CNPJ", e.cnpj], ["Tipo de negócio", e.tipo], ["Telefone", e.telefone], ["E-mail", e.email], ["Quem assina", e.responsavel], ["CPF de quem assina", cpfOf(n)], ["Ligação com a empresa", x.procurador ? "Procurador" : "Sócio"], ["Primeira unidade", e.unidades[0].name], ["Endereço", addressOf(n)]]; }
  const p = personAt(n, s);
  return [["Nome completo", p.nome], ["CPF", cpfOf(n)], ["Nascimento", `${String(1 + (n % 28)).padStart(2, "0")}/${String(1 + (n % 12)).padStart(2, "0")}/${1975 + (n % 30)}`], ["Nome da mãe", "Nome de exemplo"], ["Celular", p.celular], ["E-mail", p.email], ["Endereço", addressOf(n)], ["Funções que escolheu", p.funcoes.map(jobName).join(", ")]];
}
const approveSignupDemo = (id) => { const x = open(id); settle("cadastro.aprovar", x, { feito: "aprovado", entrou: true }); };
const denySignupDemo = (id, motivo) => { needText(motivo); settle("cadastro.recusar", open(id), { feito: "recusado", motivo }, { motivo }); };
/** fixes: { papel: motivo }. A pessoa envia só isso de novo. */
function fixSignupDemo(id, fixes) {
  const x = open(id), names = Object.fromEntries(x.docs), items = Object.keys(fixes);
  if (!items.length) fail("dado-invalido", "Escolha o que precisa de correção.", 400);
  settle("cadastro.corrigir", x, { feito: "corrigir", corrigir: items, motivo: items.map((k) => `${names[k]}: ${fixes[k].replace(/^./, (c) => c.toLowerCase())}`).join(". ") }, { corrigir: items });
}
/** O endereço de agora dos arquivos de um item. Na demonstração não há arquivo: a tela desenha o exemplo. */
const renewFilesDemo = async () => ({});
/** Aprova um documento, ou aceita a carteira só para as funções escolhidas. */
function approvePaperDemo(id, funcoes) {
  const x = open(id);
  if (x.tipo === "carteira" && !funcoes?.length) fail("funcao", "Escolha pelo menos uma função.", 400);
  settle(x.tipo === "carteira" ? "carteira.aceitar" : "documento.aprovar", x, { feito: "aprovado", ...(funcoes && { aceitas: funcoes }) });
}
/** A troca que não serviu devolve o que valia antes, menos na procuração. */
export const oldComesBack = (x) => !!x.anterior && x.doc !== "procuracao";
function refusePaperDemo(id, recusa, motivo) { const x = open(id); settle(x.tipo === "carteira" ? "carteira.recusar" : "documento.recusar", x, { feito: "recusado", recusa, motivo, voltou: oldComesBack(x) }, { recusa }); }
/** Abre a verificação. As missões escolhidas são canceladas sem falta; as outras continuam. */
function suspectPaperDemo(id, { recusa, nota, reservas = [] }) {
  const x = open(id), shop = x.area === "empresa", em = now(), alerta = `alerta-${id}`; needText(nota);
  settle("alerta.fraude", x, { feito: "recusado", recusa, motivo: nota, suspeita: true }, { recusa }, {
    alertas: { [alerta]: { novo: true, nome: x.nome, foto: x.foto, area: x.area, conta: x.conta, empresa: shop ? x.empresa : null, origem: x.tipo, alvo: id, doc: x.doc, docNome: x.name, funcoes: x.funcoes || [], anterior: x.anterior, nota, situacao: "aberto", trava: locksNow(x.area), abertoPor: "admin@exemplo.com", abertoEm: em, desde: em } },
  });
  if (reservas.length) cancelBookings(x.conta, reservas);
}
function cancelBookingsDemo(conta, ids) {
  const mine = bookingsOf(conta).futuras.filter((r) => ids.includes(r.id));
  if (!mine.length) fail("ja-cancelada", "Estas missões já não estão marcadas.", 409);
  record("reservas", "reserva.cancelar", [{ id: conta, nome: personAt(numberOf(conta), adminNow()).nome, alvo: conta, detalhe: { quantas: mine.length } }], { reservas: Object.fromEntries(mine.map((r) => [r.id, { cancelada: true }])) });
}
/** decisao: "limpar" ou "confirmar". aceitar: o arquivo passa a valer. Limpar serve também para o que já estava confirmado. */
function decideAlertDemo(id, { decisao, nota, aceitar = false, funcoes = [] }) {
  const a = cadastrosNow().alertas.find((x) => x.id === id) || fail("nao-existe", "Esta verificação não está mais aqui.", 404), clear = decisao === "limpar"; needText(nota);
  if (a.situacao === "limpo" || (!clear && a.situacao === "confirmado")) fail("ja-decidido", "Outra pessoa da equipe já decidiu.", 409);
  if (clear && aceitar && a.origem === "carteira" && !funcoes.length) fail("funcao", "Escolha pelo menos uma função.", 400);
  record("alertas", `alerta.${decisao}`, [{ id, nome: a.nome, alvo: ownerOf(a), patch: { situacao: clear ? "limpo" : "confirmado", feito: clear ? "limpo" : "confirmado", decisaoNota: nota, decididoEm: now(), aceitou: clear && aceitar } }], clear && a.alvo ? { cadastros: { [a.alvo]: { feito: aceitar ? "aprovado" : "recusado", suspeita: false, ...(aceitar && { aceitas: funcoes }) } } } : {});
}
/** A pessoa que vira procurador sem procuração aprovada para de publicar na hora. */
export const linkStops = (x, vinculo) => PROXY_NEEDS_PAPER && vinculo === "procurador" && x.procuracao !== "ok";
function setLinkDemo(id, vinculo, motivo) { const x = open(id); needText(motivo); record("cadastros", "empresa.vinculo", [{ id, nome: x.nome, alvo: x.empresa.id, patch: { feito: vinculo, vinculo, decididoEm: now() }, detalhe: { para: vinculo, motivo } }], { gestores: { [x.gestor]: { vinculo } } }); }

/** Pede um documento a uma pessoa ou empresa, ou a todas de uma área. `quem`: a conta, ou nulo para todas. */
function askPaperDemo({ area, quem, nome, documento, motivo, dias }) {
  needText(motivo);
  const id = `${quem || area}-${documento}`, was = adminNow().mudou.pedidosDoc?.[id];
  if (was && was.ate >= today()) fail("em-andamento", "Este pedido já foi feito e ainda está no prazo.", 409);
  record("pedidosDoc", quem ? "documento.pedir" : "documento.pedir-todos", [{ id, nome: quem ? nome : documento, alvo: quem, patch: { area, quem, documento, motivo, ate: addDays(today(), dias), em: now() } }]);
}
const askedForDemo = (id) => Object.values(adminNow().mudou.pedidosDoc || {}).filter((p) => p.quem === id);
const askedAllDemo = () => Object.values(adminNow().mudou.pedidosDoc || {}).filter((p) => !p.quem);
export const dayOf = (at) => dayShort(iso(new Date(at)));

const NONE = [], NO_BOOKINGS = { agora: [], futuras: [] }, NO_FILES = { cadastros: [], revisoes: [], documentos: [], carteiras: [], alertas: [], vinculos: [] };
/* Sem a API, a demonstração acima. Com ela, o que está em services/live/acoes/. */
export const cadastrosNow = linkRead("cadastrosNow", cadastrosNowDemo, () => NO_FILES);
export const papersFor = linkRead("papersFor", papersForDemo, () => NONE);
export const askedFor = linkRead("askedFor", askedForDemo, () => NONE);
export const askedAll = linkRead("askedAll", askedAllDemo, () => NONE);
export const alertsOf = linkRead("alertsOf", alertsOfDemo, () => NONE);
export const checkingIds = linkRead("checkingIds", checkingIdsDemo, () => new Set());
export const bookingsOf = linkRead("bookingsOf", bookingsOfDemo, () => NO_BOOKINGS);
export const othersOf = linkRead("othersOf", othersOfDemo, () => 0);
export const privateOf = linkRead("privateOf", privateOfDemo, () => NONE);
export const seeSignup = link("seeSignup", seeSignupDemo);
export const approveSignup = link("approveSignup", approveSignupDemo);
export const denySignup = link("denySignup", denySignupDemo);
export const fixSignup = link("fixSignup", fixSignupDemo);
export const approvePaper = link("approvePaper", approvePaperDemo);
export const refusePaper = link("refusePaper", refusePaperDemo);
export const suspectPaper = link("suspectPaper", suspectPaperDemo);
export const cancelBookings = link("cancelBookings", cancelBookingsDemo);
export const decideAlert = link("decideAlert", decideAlertDemo);
export const setLink = link("setLink", setLinkDemo);
export const askPaper = link("askPaper", askPaperDemo);
export const renewFiles = link("renewFiles", renewFilesDemo);
