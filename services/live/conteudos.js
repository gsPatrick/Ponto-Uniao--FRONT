/**
 * Os conteúdos de Sistema entre a API e a tela. Na API, um valor por chave, com nomes em português. Aqui, um valor por ajuste (lib/admin/content.js).
 * De um para o outro nada se perde: o que a tela não mostra volta como veio. O teste está em test/unidade/conteudos-ligados.test.js.
 */
import { api } from "@/lib/api";
import { CONTENT, legalPatch, phrases } from "@/lib/admin/content";
import arrumar, { doc } from "@/lib/config/arrumar";
import INICIAL from "@/lib/config/inicial";
import { setContents } from "@/services/live/acoes/admin-pessoas";
import { sendTo } from "@/services/live/enviar";
import { resource } from "@/services/live/espiar";
import { joined, words } from "@/services/live/painel";

const BASE = arrumar(INICIAL), list = (v) => (Array.isArray(v) ? v.filter((x) => x !== null && x !== undefined) : []), solid = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});
const at = (o, path) => path.reduce((v, k) => v?.[k], o);
const put = (o, [k, ...rest], v) => ({ ...solid(o), [k]: rest.length ? put(o?.[k], rest, v) : v });
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/* Cada tipo: read(conteúdo inteiro, caminho, ajuste) e write(conteúdo inteiro, caminho, valor da tela). */
const plain = { read: (v, path) => at(v, path), write: (v, path, x) => (path.length ? put(v, path, x) : x) };
/** "Outro" não desliga nas listas em que a tela já o prende. */
const locks = (id) => CONTENT[id].first(BASE).some((i) => i.fixed);
const items = {
  read: (v, path, id) => list(at(v, path)).map((i) => ({ id: words(i.id), ...(i.grupo && { grupo: i.grupo }), name: words(i.nome), ...("texto" in i && { text: words(i.texto) }), on: i.ligado !== false, ...(i.id === "outro" && locks(id) && { fixed: true }) })),
  write: (v, path, x) => put(v, path, x.map((i) => ({ ...list(at(v, path)).find((o) => o.id === i.id), id: i.id, ...(i.grupo && { grupo: i.grupo }), nome: i.name.trim(), ...("text" in i && { texto: i.text.trim() }), ligado: !!i.on }))),
};
/** Assunto é só o nome. O desligado fica à parte, e volta para o fim da lista. */
const subjects = {
  read: (v, path) => [...list(at(v, path)).map((n) => [n, true]), ...list(at(v?.desligados, path)).map((n) => [n, false])].map(([n, on]) => ({ id: n, name: n, on, ...(on && at(BASE.suporte.assuntos, path)?.includes(n) && CONTENT[`lista.suporte.assuntos.${path.join(".")}`].first(BASE).find((i) => i.id === n)?.fixed && { fixed: true }) })),
  write: (v, path, x) => { const off = solid(v.desligados), all = Object.fromEntries(["autonomo", "empresa"].map((a) => [a, { suporte: [], problema: [], ...off[a] }])); return { ...put(v, path, x.filter((i) => i.on).map((i) => i.name.trim())), desligados: put(all, path, x.filter((i) => !i.on).map((i) => i.name.trim())) }; },
};
const papers = {
  read: (v, path, id) => CONTENT[id].first({ documentos: { [path[0]]: list(at(v, path)).map((d) => ({ id: words(d.id), name: words(d.nome), hint: words(d.ajuda), text: words(d.texto), ligado: d.uso !== "desligado", exigido: d.uso === "exigido", photo: d.soFoto === true })) } }),
  write: (v, path, x) => put(v, path, x.map((d) => { const old = list(at(v, path)).find((o) => o.id === d.id), nome = d.name.trim(); return { id: d.id, nome, ajuda: words(d.hint).trim() || nome, texto: words(d.text).trim() || nome, tipo: old?.tipo ?? nome, soFoto: old?.soFoto ?? !!d.photo, uso: !d.on ? "desligado" : d.need ? "exigido" : "opcional" }; })),
};
const questions = {
  read: (v, [k]) => [...list(v?.[k]).map((q) => [q, true]), ...list(v?.desligadas?.[k]).map((q) => [q, false])].map(([q, on], i) => ({ id: `p${i + 1}`, name: words(q.q), text: words(q.a), on })),
  write: (v, [k], x) => { const say = (on) => x.filter((q) => !!q.on === on).map((q) => ({ q: q.name.trim(), a: q.text.trim() })); return { ...v, [k]: say(true), desligadas: { trabalhar: [], empresa: [], ...v.desligadas, [k]: say(false) } }; },
};
const contacts = { read: (v) => ({ ...solid(v), redes: Object.fromEntries(list(v?.redes).map((r) => [r.rede, r.url])) }), write: (v, _, { redes, ...x }) => ({ ...v, ...x, redes: Object.entries(redes).filter(([, url]) => url).map(([rede, url]) => ({ rede, url })) }) };
const community = { read: (v) => { const { assuntos, motivos, ...rest } = solid(v); return rest; }, write: (v, _, x) => ({ ...v, ...x }) };
const LEGAL = { termos: "termos", privacidade: "privacidade", contaPropria: "conta-propria" };
const legal = {
  read: (v, [k]) => { const d = v?.textos?.[LEGAL[k]]; return doc(d) ? d : undefined; },
  /** Todos os textos legais de uma vez: a versão sobe uma só. */
  writeAll: (v, changed) => {
    const docs = Object.fromEntries(Object.entries(changed).map(([k, doc]) => { const was = Object.fromEntries(phrases(v.textos[LEGAL[k]]).map(([p, , t]) => [p, t])); return [k, { doc, where: [...new Set(phrases(doc).filter(([p, , t]) => was[p] !== t).map(([, w]) => w))] }]; }));
    const { versao, data, mudancas } = legalPatch(docs, { textos: v }, new Date().toISOString());
    return { ...v, versao, data, mudancas, textos: { ...v.textos, ...Object.fromEntries(Object.entries(changed).map(([k, doc]) => [LEGAL[k], doc])) } };
  },
};

/** Onde cada ajuste mora: [chave da API, caminho dentro dela, tipo]. */
export function placeOf(id) {
  const [top, ...rest] = id.split(".");
  if (top === "lista") return rest[0] === "suporte" ? ["assuntos", rest.slice(2), subjects] : [rest[0], rest.slice(1), items];
  if (top === "documentos") return ["documentos", rest, papers];
  if (top === "recusas") return ["recusas", ["itens"], items];
  if (top === "motivosDaEquipe" || (top === "comunidade" && rest.length)) return [top, rest, items];
  if (top === "comunidade") return [top, [], community];
  if (top === "contatos") return [top, [], contacts];
  if (top === "duvidas") return [top, rest, questions];
  if (top === "legal") return [top, rest, legal];
  return [{ papel: "papeis", email: "emails", aviso: "avisos" }[top] ?? top, rest.length ? [rest.join(".")] : [], plain];
}
/** Um ajuste, a partir do conteúdo inteiro da API. O que não veio, ou não dá para ler, vale como no começo. */
export function readOne(id, whole) {
  const [, path, kind] = placeOf(id), first = CONTENT[id].first(BASE);
  try { const v = kind.read(whole, path, id); if (v === undefined || v === null || Array.isArray(v) !== Array.isArray(first)) return first; return Array.isArray(v) ? v : { ...first, ...Object.fromEntries(Object.entries(v).filter(([k, x]) => typeof x === typeof first[k] || !(k in first))) }; } catch { return first; }
}
/** { chave: conteúdo inteiro } com as trocas da tela. now(chave): o conteúdo de agora. */
export function writeAll(values, now) {
  const out = {}, laws = {};
  for (const [id, v] of Object.entries(values)) {
    const [key, path, kind] = placeOf(id);
    if (kind === legal) laws[path[0]] = v; else out[key] = kind.write(out[key] ?? now(key), path, v);
  }
  return { ...out, ...(Object.keys(laws).length && { legal: legal.writeAll(now("legal"), laws) }) };
}

export const CONTENTS = resource("/equipe/conteudos", { empty: { itens: [] }, map: (r) => ({ itens: list(r?.itens) }), area: "admin" });
setContents(CONTENTS); // Sistema espera por eles antes de abrir
/** 20 por vez: cada item traz o conteúdo inteiro de antes e de depois. */
const PAST = resource("/equipe/conteudos/historico?valores=sim&limite=20", { empty: { itens: [] }, map: (r) => ({ itens: list(r?.itens) }), all: true, area: "admin" });

const opened = new Map(); // versão da tela → { chave: versão }, para dizer de onde a pessoa partiu
const viewNow = joined([CONTENTS], ({ itens }) => {
  const by = Object.fromEntries(itens.map((c) => [c.chave, c])), read = new Map(), version = Math.max(0, ...itens.filter((c) => !["regras", "funcoes"].includes(c.chave)).map((c) => c.versao ?? 0));
  opened.set(version, Object.fromEntries(itens.map((c) => [c.chave, c.versao]))); if (opened.size > 50) opened.delete(opened.keys().next().value);
  return { version, whole: (key) => by[key]?.valor, value: (id) => { if (!read.has(id)) read.set(id, readOne(id, by[placeOf(id)[0]]?.valor)); return read.get(id); } };
});
const IDS = Object.keys(CONTENT);
/** Cada versão da API é de uma chave só: aqui vira os ajustes que mudaram dentro dela. */
const pastNow = joined([PAST], ({ itens }) => itens.map((v) => {
  const mudou = IDS.filter((id) => placeOf(id)[0] === v.chave).map((conteudo) => ({ conteudo, antes: readOne(conteudo, v.antes), depois: readOne(conteudo, v.valor) })).filter((m) => !same(m.antes, m.depois)).map(({ depois, ...m }) => ({ ...m, itens: CONTENT[m.conteudo].say(m.antes, depois) }));
  return { versao: v.versao, em: v.em, por: words(v.por?.nome), motivo: words(v.motivo), mudou: mudou.filter((m) => m.itens.length) };
}).filter((v) => v.mudou.length));
export { pastNow, viewNow };

/** Uma chave de cada vez, na ordem em que mudaram. Se uma for recusada, as de antes já estão valendo, e a tela mostra o que falta. */
export async function sendContent(call, { base, values, reason = "", password = "" }) {
  let ready = values;
  if (/^data:|^blob:/.test(values.seguro?.imagem ?? "")) { const { id } = await sendTo("admin", ["POST", "/equipe/seguro/imagem"], { src: values.seguro.imagem }); ready = { ...values, seguro: { ...values.seguro, imagem: id } }; }
  const view = viewNow(), from = opened.get(base) ?? opened.get(view.version) ?? {}, answers = [];
  for (const [chave, valor] of Object.entries(writeAll(ready, view.whole))) answers.push(await call("PUT", `/equipe/conteudos/${chave}`, { base: from[chave], valor, motivo: reason.trim(), ...(password && { senha: password }) }));
  return { version: Math.max(0, ...answers.map((r) => r?.versao ?? 0)) };
}
