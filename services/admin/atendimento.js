/** Suporte, dados pessoais, acidentes, revisão da conta, notas contestadas e camisetas. Rotas: /pedidos, /revisoes, /avaliacoes, /camisetas. */
import { face } from "@/lib/faces";
import { stampOf } from "@/lib/admin/requests";
import { addDays, iso } from "@/lib/missions";
import { personName, sample, shopName } from "@/services/admin/demo";
import { postPhoto } from "@/services/admin/pictures";
import { apply, fail, live, record, waitingOf } from "@/services/admin/store";
import { configNow } from "@/services/config";
import { rulesNow } from "@/services/rules";
import { link, linkRead } from "@/services/live/ligar";

const HOUR = 3600000, NAME = "atendimento", QUEUES = ["suporte", "lgpd", "seguro", "contas", "avaliacoes", "camisetas"];
const KIND = { suporte: "suporte", lgpd: "dados", seguro: "acidente", contas: "conta" };
/** Quantos já resolvidos há em cada volume. */
const PAST = { novo: 0, poucos: 1, comum: 3, muitos: 40 };
const ASK = {
  suporte: [["Pagamento", "O meu Pix da semana não caiu ainda. Já conferi no banco e não apareceu nada."], ["Aplicativo", "O botão do check-in não abre a câmera no meu celular."], ["Horas erradas", "Trabalhei quatro horas e a loja colocou três. O encarregado viu a hora em que saí."], ["Cadastro", "Mudei de endereço e o aplicativo continua mostrando missões do bairro antigo."]],
  lgpd: [["Saber o que vocês têm", "Quero saber quais dados meus estão guardados com vocês."], ["Apagar o que não é preciso", "Podem apagar o meu endereço antigo?"], ["Saber com quem compartilham", "Quais empresas receberam os meus dados?"], ["Rever uma decisão automática", "Fui recusado em uma missão sem saber o motivo. Quero que uma pessoa confira."]],
  seguro: [["Seguro de acidentes", "Escorreguei no piso molhado perto do estoque e machuquei o punho. Fui atendido no posto."], ["Seguro de acidentes", "Uma caixa caiu no meu pé na hora de repor. Está inchado, mas consigo andar."]],
  contas: [["Revisão da conta", "A minha conta foi desativada e não entendi o motivo. Quero voltar a trabalhar."], ["Revisão da conta", "Fiquei sem usar o aplicativo por um tempo e agora não consigo reservar. Podem rever?"]],
};
const REPLY = { suporte: "Verifiquei aqui e já está certo. Se aparecer de novo, me avise.", lgpd: "O que você pediu sobre os seus dados está feito.", seguro: "O seu relato foi enviado à seguradora. Escrevo aqui quando ela responder.", contas: "Conferimos o seu pedido, e a conta voltou a funcionar." };
const STREET = ["Rua das Acácias, 120, Centro", "Rua Sete de Setembro, 45, casa 2, Vila Nova", "Avenida Brasil, 1800, bloco B, apto 34, Jardim América"];
const addressOf = (i, many) => (many && i % 7 === 3 ? "Avenida Professora Maria Aparecida de Albuquerque e Vasconcelos, 12345, bloco 10, apartamento 1204, Residencial Novo Horizonte" : STREET[i % 3]);
const LONG = "Tentei explicar para o encarregado no dia, mas ele estava ocupado e pediu para eu falar com vocês pelo aplicativo. ";
const shift = (iso0, h) => new Date(Date.parse(iso0) + h * HOUR).toISOString();
/** O pedido inteiro, no formato de GET /pedidos. O item já traz id, nome, conta, desde e o prazo da equipe. */
function request(fila, x, i, many) {
  const [assunto, texto] = ASK[fila][i % ASK[fila].length], shop = fila === "suporte" && i % 3 === 2, email = `${x.nome.split(" ")[0].toLowerCase().normalize("NFD").replace(/[^a-z]/g, "")}${i}@exemplo.com`;
  const photo = fila === "seguro" || (fila === "suporte" && i % 4 === 1) ? [{ id: `foto-${x.id}`, tipo: "imagem", nome: "foto.jpg", tamanho: 184000, src: postPhoto(i) }] : null;
  return {
    ...x, tipoDaCaixa: KIND[fila], fila, grupo: fila === "contas" ? "conta" : fila, assunto, texto: many && i === 0 ? texto + " " + LONG.repeat(4).trim() : texto, data: stampOf(x.desde), situacao: "enviado", conversa: [], ...(photo && { anexos: photo }),
    foto: i % 3 === 1 ? face(x.nome) : "", onde: fila === "seguro" ? `${shopName(i % 6, many)}, Centro` : "", de: { id: x.conta, area: shop ? "empresa" : "autonomo", nome: x.nome, email, celular: `(11) 90000-${String(2000 + i).slice(-4)}`, ...(shop && { empresa: { nome: shopName(i % 6, many) } }) },
    ...(fila === "lgpd" && { prazo: addDays(iso(new Date(x.desde)), configNow().limites.prazoDosDados) }), ...(fila === "seguro" && { quando: stampOf(shift(x.desde, -2)), role: ["Reposição", "Estoque"][i % 2] }), ...(fila === "contas" && { situacaoDaConta: i % 2 ? "inativada" : "desativada" }),
  };
}
function past(fila, s) {
  return Array.from({ length: PAST[s.volume] }, (_, i) => {
    const nome = personName(60 + i * 3 + fila.length, false), desde = new Date(s.em - (60 + i * 31) * HOUR).toISOString(), p = request(fila, { id: `${fila}-f${i}`, nome, conta: `p${60 + i * 3 + fila.length}`, desde }, i, false), mudouEm = shift(desde, 6);
    return { ...p, situacao: i % 2 ? "encerrado" : "respondido", feito: "respondido", mudouEm, conversa: [{ de: "suporte", texto: REPLY[fila], em: stampOf(mudouEm) }] };
  });
}
const NOTE = [["A nota não é justa", "Cheguei no horário e fiz tudo o que pediram. A nota não combina com o dia."], ["O comentário não é verdade", "Não saí antes. O check-out mostra a hora certa."], ["Foi outra pessoa", "Acho que confundiram com outra pessoa da equipe."]];
/** O mesmo, quando é a loja que contesta a nota de quem trabalhou. */
const SHOP_NOTE = [["A nota não é justa", "Recebemos bem e explicamos tudo na chegada. A nota não combina com o dia."], ["O comentário não é verdade", "O intervalo foi dado. Está no registro da missão."], ["Foi outra loja", "Acho que confundiram com outra loja da rede."]], SHOP_TEXT = ["Demoraram para me receber.", "Não me deram o intervalo combinado.", ""];
const noteOf = (x, i, many) => { const shop = i % 4 === 3; return { ...x, quem: shop ? "loja" : "pessoa", pessoa: x.nome, foto: i % 3 === 1 ? face(x.nome) : "", loja: shopName(i % 6, many), motivo: (shop ? SHOP_NOTE : NOTE)[i % 3][0], texto: (shop ? SHOP_NOTE : NOTE)[i % 3][1], name: ["Operador de caixa", "Reposição", "Limpeza"][i % 3], date: addDays(iso(new Date(x.desde)), -1), media: { nota: [4.2, 3.8, 1][i % 3], quantas: [12, 5, 1][i % 3] }, nota: { stars: [1, 2, 1][i % 3], text: shop ? SHOP_TEXT[i % 3] : ["Chegou atrasado e saiu antes.", "Faltou atenção na reposição.", ""][i % 3] } }; };
const shirtOf = (x, i, many) => ({ ...x, foto: i % 3 === 1 ? face(x.nome) : "", tamanho: configNow().camiseta.tamanhos[(i + 2) % configNow().camiseta.tamanhos.length], modo: i % 3 === 2 ? "retirada" : "entrega", estado: i % 5 === 1 ? "separada" : i % 5 === 2 ? "pagamento" : "pedida", total: rulesNow().values.SHIRT_PRICE, motivo: "", ...(i % 3 !== 2 && { endereco: addressOf(i, many) }) });
const pastNotes = (s) => Array.from({ length: PAST[s.volume] }, (_, i) => ({ ...noteOf({ id: `avaliacoes-f${i}`, nome: personName(90 + i, false), conta: `p${90 + i}`, desde: new Date(s.em - (70 + i * 40) * HOUR).toISOString() }, i, false), feito: i % 2 ? "mantida" : "retirada", resposta: i % 2 ? "A nota segue as regras" : "O comentário não é sobre o trabalho" }));
const pastShirts = (s) => Array.from({ length: PAST[s.volume] * 2 }, (_, i) => { const estado = ["pronta", "entregue"][i % 2]; return { ...shirtOf({ id: `camisetas-f${i}`, nome: personName(120 + i, false), conta: `p${120 + i}`, desde: new Date(s.em - (120 + i * 26) * HOUR).toISOString() }, i, false), estado, feito: estado }; });

/** { fila: [item] }, com os decididos. */
export const atendimentoNow = live((s) => {
  const many = s.volume === "muitos";
  return Object.fromEntries(QUEUES.map((id) => { const l = sample(id, s.volume, s.em); return [id, apply(NAME, id === "avaliacoes" ? [...l.map((x, i) => noteOf(x, i, many)), ...pastNotes(s)] : id === "camisetas" ? [...l.map((x, i) => ({ ...shirtOf(x, i, many), ...(i % 5 === 3 && { modo: "foto", estado: "analise", tamanho: "", endereco: undefined }) })), ...pastShirts(s)] : [...l.map((x, i) => request(id, x, i, many)), ...past(id, s)])]; }));
});
/** O que o Início, o menu, a agenda e o sino contam. */
export const queues = () => waitingOf(atendimentoNow());

/** Tudo o que chega na caixa de entrada, em uma lista só. */
const requestsNowDemo = live(() => {
  const a = atendimentoNow();
  return [...a.suporte, ...a.lgpd, ...a.seguro, ...a.contas];
});
const notesNowDemo = live(() => atendimentoNow().avaliacoes);
const shirtsNowDemo = live(() => atendimentoNow().camisetas);

const get = (list, id, what) => list.find((x) => x.id === id) || fail("nao-existe", `Não encontramos ${what}.`, 404);
const open = (id) => { const p = get(requestsNow(), id, "este pedido"); if (p.situacao === "encerrado") fail("encerrado", "Este pedido foi encerrado."); return p; };
const who = (p) => ({ id: p.id, nome: p.nome, alvo: p.conta });
function replyRequestDemo(id, texto, anexos = []) {
  const p = open(id), text = texto.trim();
  if (!text && !anexos.length) fail("dado-invalido", "Escreva a resposta ou anexe um arquivo.", 400);
  const em = new Date().toISOString();
  record(NAME, "pedido.responder", [{ ...who(p), patch: { situacao: "respondido", feito: "respondido", mudouEm: em, conversa: [...p.conversa, { de: "suporte", texto: text, em: stampOf(em), ...(anexos.length && { anexos }) }] }, detalhe: { assunto: p.assunto, ...(anexos.length && { anexos: anexos.length }) } }]);
}
function closeRequestDemo(id) {
  const p = open(id);
  record(NAME, "pedido.encerrado", [{ ...who(p), patch: { situacao: "encerrado", feito: "encerrado", mudouEm: new Date().toISOString() }, detalhe: { assunto: p.assunto } }]);
}
/** Aceitar reativa a conta. A resposta entra na conversa, e o pedido encerra. */
function decideReviewDemo(id, aceita, motivo) {
  const p = open(id), em = new Date().toISOString(), text = motivo.trim();
  if (p.fila !== "contas") fail("situacao", "Este pedido não é de revisão da conta.");
  if (text.length < 5) fail("dado-invalido", "Escolha o motivo.", 400);
  record(NAME, aceita ? "revisao.aceitar" : "revisao.negar", [{ ...who(p), patch: { situacao: "encerrado", feito: aceita ? "aceito" : "negado", mudouEm: em, conversa: [...p.conversa, { de: "suporte", texto: `${aceita ? "A sua conta voltou a funcionar." : "A conta continua como está."} ${text}.`, em: stampOf(em) }] }, detalhe: { motivo: text } }], aceita ? { contas: { [p.conta]: { situacao: "ativa", motivo: "", origem: null } } } : {});
}
/** A média de quem recebeu a nota, com ela e sem ela. Só uma nota: sem ela, não há média. */
const averagesDemo = ({ media: { nota, quantas }, nota: { stars } }) => ({ antes: nota, quantas, depois: quantas > 1 ? Math.round(((nota * quantas - stars) / (quantas - 1)) * 10) / 10 : null });
function decideNoteDemo(id, aceita, resposta) {
  const n = get(notesNow(), id, "esta contestação");
  if (n.feito) fail("ja-decidido", "Outra pessoa já decidiu.", 409);
  record(NAME, aceita ? "nota.retirar" : "nota.manter", [{ ...who(n), nome: n.quem === "loja" ? n.loja : n.pessoa, patch: { feito: aceita ? "retirada" : "mantida", resposta }, detalhe: { motivo: resposta } }]);
}
const STEPS = ["pedida", "separada", "pronta", "entregue"];
function confirmShirtPixDemo(id) {
  const c = get(shirtsNow(), id, "este pedido");
  if (c.estado !== "pagamento") fail("etapa", "Este pedido já mudou de etapa. Atualize a página e veja como ficou.");
  record(NAME, "camiseta.etapa", [{ ...who(c), patch: { estado: "pedida" }, detalhe: { de: c.estado, para: "pedida", valor: c.total } }]);
}
/** Uma etapa de cada vez, como na API. Uma que já mudou não impede as outras: devolve { feitas, falhas }. */
function moveShirtsDemo(ids, estado) {
  const all = shirtsNow(), ok = [], falhas = [];
  for (const id of new Set(ids)) { const c = all.find((x) => x.id === id); if (c && c.modo === "foto" && c.estado === "analise" && estado === "entregue") ok.push(c); else if (c && c.modo !== "foto" && STEPS.indexOf(estado) === STEPS.indexOf(c.estado) + 1 && STEPS.includes(c.estado)) ok.push(c); else falhas.push(id); }
  if (!ok.length) fail("etapa", "Esta não é a próxima etapa do pedido.");
  record(NAME, "camiseta.etapa", ok.map((c) => ({ ...who(c), patch: { estado, ...(!["pedida", "separada"].includes(estado) && { feito: estado }) }, detalhe: { de: c.estado, para: estado } })));
  return { feitas: ok.map((c) => c.id), falhas };
}
function refuseShirtDemo(id, motivo) {
  const c = get(shirtsNow(), id, "este pedido");
  if (!["pagamento", "analise", "pedida", "separada", "pronta"].includes(c.estado)) fail("etapa", "Este pedido já terminou.");
  record(NAME, "camiseta.etapa", [{ ...who(c), patch: { estado: "recusada", motivo, feito: "recusada" }, detalhe: { de: c.estado, para: "recusada", motivo } }]);
}

const NONE = [], NO_NOTE = { antes: null, quantas: 0, depois: null };
/* Sem a API, a demonstração acima. Com ela, o que está em services/live/acoes/. */
export const requestsNow = linkRead("requestsNow", requestsNowDemo, () => NONE);
export const notesNow = linkRead("notesNow", notesNowDemo, () => NONE);
export const shirtsNow = linkRead("shirtsNow", shirtsNowDemo, () => NONE);
export const averages = linkRead("averages", averagesDemo, () => NO_NOTE);
export const replyRequest = link("replyRequest", replyRequestDemo);
export const closeRequest = link("closeRequest", closeRequestDemo);
export const decideReview = link("decideReview", decideReviewDemo);
export const decideNote = link("decideNote", decideNoteDemo);
export const confirmShirtPix = link("confirmShirtPix", confirmShirtPixDemo);
export const moveShirts = link("moveShirts", moveShirtsDemo);
export const refuseShirt = link("refuseShirt", refuseShirtDemo);
