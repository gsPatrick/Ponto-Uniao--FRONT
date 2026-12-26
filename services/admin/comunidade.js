/** Publicações, perfis e dicas para ler. Rotas: /comunidade/fila, /comunidade/itens, /comunidade/perfis, /dicas. */
import { face } from "@/lib/faces";
import { personName, sample } from "@/services/admin/demo";
import { postPhoto } from "@/services/admin/pictures";
import { apply, fail, live, record, waitingOf } from "@/services/admin/store";
import { configNow } from "@/services/config";
import { link, linkRead } from "@/services/live/ligar";

const NONE = [], HOUR = 3600000, NAME = "comunidade", PAST = { novo: 0, poucos: 1, comum: 3, muitos: 40 };
const TEXTS = ["Fui na loja da avenida ontem e o encarregado de lá não respeita ninguém. Fica de olho quem for.", "Cheguei quinze minutos antes e deu tempo de tomar água e achar o vestiário com calma. Recomendo.", "Vendo uniforme quase novo, tamanho M. Quem quiser, me chama.", "Vocês separam quanto do Pix da semana? Queria uma ideia para guardar uma parte.", "Hoje a prateleira ficou assim. Deu orgulho."];
const LONG = "Hoje aprendi que organizar a bancada antes de começar poupa metade do tempo, e que perguntar cedo evita refazer depois. ";
/** denunciada, à espera, contestada e perfil denunciado, nesta ordem. Cada item traz só um motivo para estar aqui. */
const KINDS = ["denuncia", "analise", "denuncia", "contestacao", "perfil"];
/** O item de GET /comunidade/fila. Quem denunciou nunca vem: nem a equipe vê. */
function itemOf(x, i, many) {
  const kind = KINDS[i % 5], { assuntos, motivos } = configNow().comunidade, profile = kind === "perfil", n = kind === "denuncia" || profile ? (many && i < 5 ? 128 + i : 1 + ((i * 2 + 2) % 4)) : 0, turn = Math.floor(i / 5);
  const text = profile ? "Faço entregas por fora, chama no privado." : TEXTS[(i + turn) % 5];
  return {
    ...x, tipo: profile ? "perfil" : "item", pai: i % 7 === 6 && !profile ? "x1" : "", texto: many && i < 2 ? `${text} ${LONG.repeat(3)}`.trim() : text, assunto: profile ? "" : assuntos[i % assuntos.length][0], foto: kind === "analise" && !turn ? postPhoto(i) : "",
    situacao: kind === "analise" ? "analise" : kind === "contestacao" ? "retirada" : profile ? "ativo" : "publicada", motivo: kind === "contestacao" ? "Fala mal de uma loja ou de alguém" : "", rosto: i % 3 === 1 ? face(x.nome) : "",
    denuncias: Array.from({ length: n }, (_, k) => ({ motivo: motivos[(i + (k % 3 === 2 ? 1 : 0)) % motivos.length][0], texto: k === 0 ? "Isso não combina com a Comunidade." : "", em: x.desde })), contestacao: kind === "contestacao" ? { texto: "Não falei o nome de ninguém. Só contei o que aconteceu comigo.", em: x.desde } : null, de: { id: x.conta, perfil: `perfil-${x.conta}`, nome: x.nome },
  };
}
const TIPS = ["Leve uma garrafa de água. Em função que exige força, um gole a cada pausa faz diferença.", "Fotografe a escala da semana. Assim você não depende de internet para saber a hora.", "Chegou cedo? Pergunte onde fica a entrada de quem trabalha. Quase nunca é a da frente."];
const tipOf = (x, i, many) => ({ ...x, texto: many && i === 0 ? LONG.repeat(3).trim() : TIPS[i % 3], assunto: ["cuidado", "trabalho", "chegada"][i % 3], situacao: "analise", motivo: "", rosto: i % 3 === 1 ? face(x.nome) : "" });
const past = (s, from, make) => Array.from({ length: PAST[s.volume] }, (_, i) => make({ id: `${from}-f${i}`, nome: personName(150 + i, false), conta: `p${150 + i}`, desde: new Date(s.em - (50 + i * 44) * HOUR).toISOString() }, i));
const WHY = ["Mostra dados de alguém", "Propaganda ou venda", "Foto ou texto impróprio"];
/** { fila: [item] }, com os decididos. */
export const comunidadeNow = live((s) => {
  const many = s.volume === "muitos";
  return {
    comunidade: apply(NAME, [...sample("comunidade", s.volume, s.em).map((x, i) => itemOf(x, i, many)), ...past(s, "comunidade", (x, i) => ({ ...itemOf(x, i === 1 ? 4 : 0, false), denuncias: [], situacao: i === 1 ? "parado" : "retirada", motivo: WHY[i % 3], feito: i === 1 ? "parar" : "retirar" }))]),
    dicas: apply(NAME, [...sample("dicas", s.volume, s.em).map((x, i) => tipOf(x, i, many)), ...past(s, "dicas", (x, i) => { const no = i % 3 === 2; return { ...tipOf(x, i, false), situacao: no ? "recusada" : "publicada", motivo: no ? "Já existe uma dica assim" : "", feito: no ? "recusar" : "publicar" }; })]),
  };
});
/** O que o Início, o menu, a agenda e o sino contam. */
export const queues = () => waitingOf({ comunidade: postsNow(), dicas: tipsNow() });
export const postsNow = linkRead("postsNow", live(() => comunidadeNow().comunidade), () => NONE);
export const tipsNow = linkRead("tipsNow", live(() => comunidadeNow().dicas), () => NONE);

export const isOut = (x) => x.situacao === "retirada" || x.situacao === "parado";
const limitedOf = (p) => ({ novo: true, tipo: "perfil", nome: p.nome, conta: p.conta, rosto: p.rosto, desde: new Date().toISOString(), pai: "", texto: "", assunto: "", foto: "", denuncias: [], contestacao: null, de: p.de });
/**
 * decisao: "publicar" aprova, mantém ou devolve; "retirar" tira do ar; "limitar" tira e deixa a pessoa só lendo.
 * No perfil: "liberar" ou "parar". Sair do ar e parar pedem motivo, que a pessoa lê. Vai em POST /comunidade/itens e /comunidade/perfis.
 */
export const decidePost = link("decidePost", (id, decisao, motivo = "") => {
  const p = postsNow().find((x) => x.id === id) || fail("nao-existe", "Não encontramos esta publicação.", 404), why = motivo.trim(), profile = p.tipo === "perfil", out = ["retirar", "limitar", "parar"].includes(decisao), waits = !p.feito;
  if (out && isOut(p) && !p.contestacao) fail("ja-decidido", "Isto já saiu da Comunidade.", 409);
  if (!out && !waits && !isOut(p)) fail("ja-decidido", "Outra pessoa já decidiu.", 409);
  if (out && why.length < 5) fail("dado-invalido", "Escolha o motivo.", 400);
  const base = { id, nome: p.nome, alvo: p.conta }, closed = { denuncias: [], contestacao: null, mudouEm: new Date().toISOString() }, detalhe = why ? { motivo: why } : {};
  if (profile) return record(NAME, out ? "comunidade.perfil-parar" : "comunidade.perfil-liberar", [{ ...base, patch: { ...closed, situacao: out ? "parado" : "ativo", motivo: out ? why : "", feito: out ? "parar" : "liberar" }, detalhe }]);
  record(NAME, out ? "comunidade.retirar" : "comunidade.publicar", [{ ...base, patch: { ...closed, situacao: out ? "retirada" : "publicada", motivo: out ? why : "", feito: out ? "retirar" : "publicar" }, detalhe }]);
  if (decisao !== "limitar") return;
  const mine = postsNow().find((x) => x.tipo === "perfil" && x.conta === p.conta);
  record(NAME, "comunidade.perfil-parar", [{ ...base, id: mine?.id || p.de.perfil, patch: { ...(!mine && limitedOf(p)), ...closed, situacao: "parado", motivo: why, feito: "parar" }, detalhe }]);
});
/** Publicar escolhe o assunto do mural; recusar pede motivo. A publicada ainda pode sair. */
export const decideTip = link("decideTip", (id, decisao, { assunto = "", motivo = "" } = {}) => {
  const d = tipsNow().find((x) => x.id === id) || fail("nao-existe", "Não encontramos esta dica.", 404), situacao = decisao === "publicar" ? "publicada" : "recusada";
  if (d.situacao === situacao) fail("ja-decidido", "Esta dica já está assim.", 409);
  if (situacao === "recusada" && motivo.trim().length < 5) fail("dado-invalido", "Escolha o motivo.", 400);
  record(NAME, `dica.${decisao}`, [{ id, nome: d.nome, alvo: d.conta, patch: { situacao, feito: decisao, motivo: situacao === "recusada" ? motivo.trim() : "", ...(assunto && { assunto }), mudouEm: new Date().toISOString() }, detalhe: motivo ? { motivo: motivo.trim() } : {} }]);
});
