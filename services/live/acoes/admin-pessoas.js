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
/* Arquivos */
const STORAGE = resource(`${E}/armazenamento`, { empty: null });
const many = (n) => Math.max(0, money(n)), weigh = (x) => ({ ...x, quantos: many(x.quantos), bytes: many(x.bytes) });
const storageNow = joined([STORAGE], (r) => r && { onde: r.onde === "cloudflare" ? "cloudflare" : "servidor", ...Object.fromEntries(["quantos", "bytes", "maior", "guardados", "trocados", "apagando"].map((k) => [k, many(r[k])])),
  tipos: list(r.tipos).filter((t) => t?.id).map(weigh), meses: list(r.meses).filter((m) => /^\d{4}-\d\d$/.test(m?.mes)).map(weigh) });
const papers = (l) => list(l).filter((d) => d.id).map((d) => ({ id: d.id, nome: words(d.nome) || "Documento", tipo: words(d.tipo), ate: words(d.ate), endereco: words(d.endereco) }));
/* Efí: só dono lê, como a lista de donos. */
export const GATEWAY = resource(`${E}/gateway`, { empty: null }), NO_GATEWAY = { dados: null, certificado: null, teste: null, pareceres: {}, falta: [], conta: null, aoTestar: "" };
/** A que a tela mostra: o rascunho feito depois da que vale, porque é nele que a pessoa está mexendo; sem rascunho, a que vale. */
function current(all) {
  const on = all.find((c) => c.situacao === "ativa"), draft = all.filter((c) => c.situacao === "rascunho").toSorted((a, b) => Date.parse(b.criadaEm) - Date.parse(a.criadaEm))[0];
  return draft && (!on || Date.parse(draft.criadaEm) > Date.parse(on.ativadaEm)) ? draft : on ?? null;
}
const gatewayNow = joined([{ now: () => (meNow()?.dono ? GATEWAY.now() : null) }], (r) => {
  if (!r) return NO_GATEWAY;
  const c = current(list(r.credenciais)), t = c?.teste, day = (p) => (/^\d{4}-\d\d-\d\d$/.test(p?.dia) ? `${p.dia}T12:00:00` : null);
  return {
    conta: c && { id: c.id, vale: c.situacao === "ativa" }, ambiente: words(r.ambiente), aoTestar: words(r.aoTestar), falta: list(r.itens).map((i) => ({ id: words(i.id), texto: words(i.texto) })),
    dados: c?.clientId ? { clientId: words(c.clientId), clientSecret: words(c.clientSecret), chavePix: words(c.chavePix), chaveComissao: words(c.chaveComissao), reserva: money(c.reserva) } : null,
    certificado: c?.certificado ? { nome: "Certificado guardado", ate: since(c.certificado.ate) } : null,
    teste: t ? { ok: t.ok === true, em: since(t.em), vale: t.vale === true, texto: words(list(t.itens).find((i) => !i.ok)?.texto) } : null,
    pareceres: Object.fromEntries(list(r.pareceres).filter(day).map((p) => [p.quem, { ok: p.ok === true, em: day(p) }])),
  };
});
/** O arquivo em base64, como a API pede. */
const fileText = (f) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1] ?? ""); r.onerror = () => no(Object.assign(new Error("Não deu para ler o arquivo. Escolha de novo."), { code: "arquivo" })); r.readAsDataURL(f); });
/** Trocar é gravar outra, a partir da que está na tela. A primeira diz o ambiente deste servidor. */
const from = () => { const g = gatewayNow(); return { parcial: true, ...(g.conta ? { base: g.conta.id } : { ambiente: g.ambiente }) }; }, mineEfi = (act) => at("gateway/credenciais", gatewayNow().conta?.id ?? "", act);
const localDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Cada leitura desta lista vira uma linha na auditoria da API. Por isso ela não é relida a cada mudança da tela, só de 10 em 10 minutos. */
function seldom(source, ms = 6e5) {
  let who, at = 0, value = null;
  return { now: () => { if (who !== accountNow("admin") || Date.now() - at > ms) { const s = source.state(); value = s.value; who = accountNow("admin"); at = s.loading || s.error ? 0 : Date.now(); } return value; } };
}
const GONE_ACCOUNTS = resource(`${E}/registros-de-acesso?limite=100`, { empty: { itens: [] }, all: true });
const excluidasNow = joined([seldom(GONE_ACCOUNTS)], (r) => list(r.itens).filter((x) => x.conta).map((x) => ({ id: x.conta, codigo: words(x.codigo), nome: "Conta excluída", excluidaEm: since(/^\d{4}-\d\d-\d\d$/.test(x.excluidaEm) ? `${x.excluidaEm}T12:00:00` : x.excluidaEm) }))); // só o dia: à meia-noite de Londres viraria a véspera

/** O número da etiqueta. Contar não abre a lista, e não vira linha na auditoria. */
const GONE_COUNT = resource(`${E}/registros-de-acesso?contar=sim`, { empty: { total: 0 } });
const excluidasTotal = joined([GONE_COUNT], (r) => money(r?.total));
/* Uso do aplicativo */
const USAGE = resource((dias, area) => `${E}/uso?dias=${dias}${area ? `&area=${area}` : ""}`, { empty: null });
/** Um número vazio vira zero e some da lista. lost: a API não respondeu, e a tela oferece tentar de novo. */
const uses = (l, key) => list(l).map((x) => ({ ...x, [key]: words(x[key]), vezes: Math.max(0, money(x.vezes)) })).filter((x) => x[key] && x.vezes);
const usageNow = (dias, area = "") => { const { value: r, error } = USAGE.state(dias, area); return r ? { total: Math.max(0, money(r.total)), telas: uses(r.telas, "tela"), aparelhos: uses(r.aparelhos, "aparelho"), instalado: Math.max(0, money(r.instalado)) } : error ? { lost: true } : null; };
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
  seeAccess: { send: (conta, motivo) => ["POST", `${E}/registros-de-acesso`, { conta, motivo: motivo.trim() }], back: (r) => ({ ...r, itens: list(r?.itens), documentos: papers(r?.documentos) }), refresh: false },
  testStorage: { send: () => ["POST", `${E}/armazenamento/teste`], back: (r) => ({ ok: r?.ok === true, texto: words(r?.texto) || "Não deu para testar agora." }) },
  setOwner: { send: ({ id, dono, senha }) => ["PUT", at("donos", id === ME ? meNow()?.id : id), { dono, senha }] },
  addAccess: { send: ({ email, senha }) => ["POST", `${E}/acessos`, { email: email.trim(), senha }] },
  setAccess: { send: ({ id, ativo, senha }) => ["PUT", at("acessos", id), { ativo, senha }] },
  saveGateway: { send: ({ clientId, clientSecret, chavePix, chaveComissao, reserva, senha }) => ["POST", `${E}/gateway/credenciais`, { senha, ...from(), clientId: clientId.trim(), clientSecret: clientSecret.trim(), chavePix: chavePix.trim(), ...(chaveComissao?.trim() && { chaveComissao: chaveComissao.trim() }), reserva }] },
  saveCertificate: { run: async (call, { arquivo, senha, senhaCertificado }) => call("POST", `${E}/gateway/credenciais`, { senha, ...from(), certificado: await fileText(arquivo), ...(senhaCertificado && { senhaCertificado }) }) },
  testGateway: { send: () => ["POST", mineEfi("testar"), { ciente: true }], back: (r) => r?.teste?.ok === true },
  useThisGateway: { send: ({ senha, outraConta }) => ["POST", mineEfi("ativar"), { senha, ...(outraConta && { outraConta: true }) }] },
  saveShareKey: { send: ({ chaveComissao, senha }) => ["POST", `${E}/gateway/credenciais`, { senha, ...from(), chaveComissao: chaveComissao.trim() }] },
  turnOffGateway: { send: ({ senha, motivo, mesmoAssim }) => ["POST", mineEfi("desligar"), { senha, motivo: motivo.trim(), ...(mesmoAssim && { mesmoAssim: true }) }] },
  askNotices: { send: ({ senha }) => ["POST", mineEfi("avisos"), { senha }] },
  saveOpinion: { send: ({ quem, ok, nota, senha }) => ["POST", `${E}/gateway/pareceres`, { senha, quem, ok, dia: localDay(), nota: nota.trim() }] },
  /** O texto de todos os ajustes é grande: só vem quando alguém salva em Sistema. */
  publishContent: { run: async (call, dados) => (await import("@/services/live/conteudos")).sendContent(call, dados) },
  testEmail: { send: (modelo, textos) => ["POST", `${E}/emails/${encodeURIComponent(modelo)}/teste`, { textos }], refresh: false },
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
export const reads = { storageNow, cursosNow, postsNow, tipsNow, registroNow, ownersNow, gatewayNow, excluidasNow, excluidasTotal, pessoasNow, empresasNow, totalOf, closingsNow, contaOf, fichaOf, pendingOf, usageNow };
/** Os textos do Sistema: quem os lê (services/live/conteudos.js) se apresenta aqui, para não pesar nas outras áreas. */
let contents = null;
export const setContents = (r) => { contents = r; };
const READY = { state: () => ({ loading: false, lost: false }) };
export const screens = {
  "/admin/sistema": [() => contents ?? READY], "/admin/comecar": [() => contents ?? READY],
  ...contas.screens, "/admin/cursos": [CLASSES], "/admin/comunidade": [POSTS, GONE], "/admin/dicas": TIPS, "/admin/registro": [LOG], "/admin/uso": [{ state: () => USAGE.state(30, "") }] };
