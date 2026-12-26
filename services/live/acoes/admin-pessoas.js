/** Admin, pessoas e ajustes: pessoas, empresas, cursos, Comunidade, dicas, sistema e registro. Formato em ./index.js. O que cada campo vira está nas fichas, em Maturacao/paginas/admin-*.md. */
import { accountNow, meNow } from "@/services/live/base";
import accounts, * as contas from "@/services/live/contas";
import { resource } from "@/services/live/espiar";
import { joined, listOf, money, since, words } from "@/services/live/painel";

const E = "/equipe", at = (what, id, act) => `${E}/${what}/${encodeURIComponent(id)}${act ? `/${act}` : ""}`;
const list = (v) => (Array.isArray(v) ? v.filter(Boolean) : []);

/* Turmas */
const CLASSES = listOf(`${E}/turmas?situacao=todas&pessoas=sim`);
const person = (p) => ({ ...p, conta: words(p.conta), name: words(p.name), stage: words(p.stage) || "inscrita", marcadaEm: p.marcadaEm ?? null });
/** Turma antiga, sem dia, não tem lugar em nenhuma aba da tela. */
const cursosNow = joined([CLASSES], (r) => r.itens.filter((t) => /^\d{4}-\d\d-\d\d$/.test(t.date)).map((t) => {
  const start = money(t.start), hours = money(t.hours), [y, m, d] = t.date.split("-").map(Number);
  return { ...t, name: words(t.name), nome: words(t.name), text: words(t.text), curso: words(t.curso), place: words(t.place), how: words(t.how), reason: words(t.reason), start, hours, seats: money(t.seats), canceled: t.canceled === true, people: list(t.people).map(person), desde: new Date(new Date(y, m - 1, d).getTime() + (start + hours) * 36e5).toISOString() };
}));
const CLASS = ["name", "text", "curso", "place", "how", "date", "start", "hours", "seats"], classOut = (d) => Object.fromEntries(CLASS.map((k) => [k, typeof d[k] === "string" ? d[k].trim() : d[k]]));

/* Comunidade e dicas */
const POSTS = listOf(`${E}/comunidade/fila?filtro=todos`), GONE = listOf(`${E}/comunidade/fila?filtro=fora`);
const reports = (l) => list(l).map((d) => ({ ...d, motivo: words(d.motivo), texto: words(d.texto) }));
const post = (feito) => (x) => ({ ...x, nome: words(x.de?.nome) || "Sem nome", conta: words(x.de?.id), texto: words(x.texto), assunto: words(x.assunto), motivo: words(x.motivo), pai: words(x.pai), foto: words(x.foto), rosto: words(x.rosto), denuncias: reports(x.denuncias), contestacao: x.contestacao ?? null, desde: since(x.contestacao?.em ?? x.denuncias?.[0]?.em ?? x.em), ...(feito && { feito: x.tipo === "perfil" ? "parar" : "retirar", mudouEm: since(x.saiuEm ?? x.em) }) });
const postsNow = joined([POSTS, GONE], (wait, out) => [...wait.itens.map(post(false)), ...out.itens.map(post(true))]);
const TIPS = ["analise", "publicada", "recusada"].map((s) => listOf(`${E}/dicas?situacao=${s}`)), DONE = { publicada: "publicar", recusada: "recusar" };
const tipsNow = joined(TIPS, (...all) => all.flatMap((r) => r.itens).map((d) => ({ ...d, nome: words(d.de?.nome) || "Sem nome", conta: words(d.de?.id), texto: words(d.texto), assunto: words(d.assunto), motivo: words(d.motivo), rosto: words(d.rosto), desde: since(d.em), ...(DONE[d.situacao] && { feito: DONE[d.situacao], mudouEm: since(d.decididaEm ?? d.em) }) })));

/* Registro */
const LOG = listOf(`${E}/auditoria`);
/** O id de quem usa este aparelho, como a tela o conhece: ME, em services/admin/store.js. Importar de lá daria a volta por settings.js. */
const ME = "a1", mine = (id) => !!id && meNow()?.id === id;
/** O valor vem em reais; a tela lê centavos. */
const deed = (a) => ({ ...a, acao: words(a.acao), nome: words(a.nome), quem: { ...a.quem, id: mine(a.quem?.id) ? ME : words(a.quem?.id), email: words(a.quem?.email) }, detalhe: { ...a.detalhe, motivo: words(a.detalhe?.motivo), centavos: Number.isFinite(a.valor) ? Math.round(a.valor * 100) : undefined }, em: since(a.em) });
/* Donos da equipe e contas excluídas */
/** Só dono lê a lista. Quem não é vê que não é, sem perguntar. */
const OWNERS = resource(`${E}/donos`, { empty: null });
const ownersNow = joined([{ now: () => (meNow()?.dono ? OWNERS.now() : null) }], (r) => {
  if (!r) { const me = meNow(); return me ? [{ id: ME, email: "", dono: me.dono === true, situacao: "ativa" }] : []; }
  return list(r.contas).map((c) => ({ id: mine(c.id) ? ME : words(c.id), email: words(c.email), dono: c.dono === true, situacao: words(c.situacao) || "ativa" }));
});
/** Cada leitura desta lista vira uma linha na auditoria da API. Por isso ela não é relida a cada mudança da tela, só de 10 em 10 minutos. */
function seldom(source, ms = 6e5) {
  let who, at = 0, value = null;
  return { now: () => { if (who !== accountNow("admin") || Date.now() - at > ms) { const s = source.state(); value = s.value; who = accountNow("admin"); at = s.loading || s.error ? 0 : Date.now(); } return value; } };
}
const GONE_ACCOUNTS = resource(`${E}/registros-de-acesso?limite=100`, { empty: { itens: [] }, all: true });
const excluidasNow = joined([seldom(GONE_ACCOUNTS)], (r) => list(r.itens).filter((x) => x.conta).map((x) => ({ id: x.conta, codigo: words(x.codigo), nome: "Conta excluída", excluidaEm: since(/^\d{4}-\d\d-\d\d$/.test(x.excluidaEm) ? `${x.excluidaEm}T12:00:00` : x.excluidaEm) }))); // só o dia: à meia-noite de Londres viraria a véspera

const registroNow = joined([LOG], (r) => r.itens.map(deed));

const { pessoasNow, empresasNow, totalOf, closingsNow, contaOf, pendingOf } = contas, fichaOf = (id) => contas.fichaOf(id, deed);

export default {
  ...accounts,
  saveClass: { send: (id, d) => (id ? ["PUT", at("turmas", id), classOut(d)] : ["POST", `${E}/turmas`, classOut(d)]) },
  cancelClass: { send: (id, motivo) => ["POST", at("turmas", id, "cancelar"), { motivo: motivo.trim() }] },
  markClass: { send: (id, marks) => ["POST", at("turmas", id, "marcas"), { marcas: Object.entries(marks).map(([conta, m]) => ({ conta, marca: m === "inscrita" ? null : m })) }] },
  decidePost: { send: (id, decisao, motivo = "") => {
    const why = motivo.trim(), body = { ...(why && { motivo: why }) };
    if (postsNow().find((x) => x.id === id)?.tipo === "perfil") return ["POST", at("comunidade/perfis", id, "decisao"), { decisao, ...body }];
    return ["POST", at("comunidade/itens", id, "decisao"), decisao === "limitar" ? { decisao: "retirar", limitar: true, ...body } : { decisao, ...body }];
  } },
  seeAccess: { send: (conta, motivo) => ["POST", `${E}/registros-de-acesso`, { conta, motivo: motivo.trim() }], back: (r) => ({ ...r, itens: list(r?.itens) }), refresh: false },
  setOwner: { send: ({ id, dono, senha }) => ["PUT", at("donos", id === ME ? meNow()?.id : id), { dono, senha }] },
  /** O texto de todos os ajustes é grande: só vem quando alguém salva em Sistema. */
  publishContent: { run: async (call, dados) => (await import("@/services/live/conteudos")).sendContent(call, dados) },
  decideTip: { send: (id, decisao, { assunto = "", motivo = "" } = {}) => ["POST", at("dicas", id, "decisao"), decisao === "publicar" ? { decisao, assunto } : { decisao: "recusar", ...(motivo.trim() && { motivo: motivo.trim() }) }] },
};
/** Foto nova vai inteira, com o corte no endereço. Só o corte mudou: a guardada é cortada de novo. */
const crop = (c) => Object.entries(c ?? {}).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join("&");
async function photo(call, patch) {
  if ("foto" in patch && !patch.foto) return call("DELETE", `${E}/eu/foto`);
  if (patch.fotoBase?.src) return call("PUT", `${E}/eu/foto?${crop(patch.fotoCorte)}`, await (await fetch(patch.fotoBase.src)).blob());
  return patch.fotoCorte ? call("PATCH", `${E}/eu/foto`, patch.fotoCorte) : null;
}
export const fields = [{ area: "admin", of: ["foto", "fotoBase", "fotoCorte"], run: photo }, { area: "admin", of: ["nome", "ocultar", "dinheiro", "cadastros", "atendimento", "operacao", "vibrar", "numero"], send: (patch) => ["PATCH", "/conta/preferencias", patch] }];
export const reads = { cursosNow, postsNow, tipsNow, registroNow, ownersNow, excluidasNow, pessoasNow, empresasNow, totalOf, closingsNow, contaOf, fichaOf, pendingOf };
/** Os textos do Sistema: quem os lê (services/live/conteudos.js) se apresenta aqui, para não pesar nas outras áreas. */
let contents = null;
export const setContents = (r) => { contents = r; };
const READY = { state: () => ({ loading: false, lost: false }) };
export const screens = {
  "/admin/sistema": [() => contents ?? READY],
  ...contas.screens, "/admin/cursos": [CLASSES], "/admin/comunidade": [POSTS, GONE], "/admin/dicas": TIPS, "/admin/registro": [LOG] };
