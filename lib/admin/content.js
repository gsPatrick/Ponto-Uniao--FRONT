/**
 * Tudo o que a equipe troca em Sistema e não é regra: contatos, empresa, listas, documentos, Comunidade, e-mails, avisos, papéis, termos e dúvidas.
 * Cada conteúdo tem um id. Aqui estão o nome, o valor inicial, como ele vai para a tela das pessoas (config) e como a mudança é dita. Quem guarda é services/admin/conteudos.js.
 *   first(config)          o valor de antes de qualquer troca
 *   patch(valor, ver)      o que muda em services/config.js. ver(id): o valor de outro conteúdo. Sem patch, só o painel usa
 *   say(antes, depois)     [{ id, name, from, to }] em palavras
 *   wrong(valor, extra)    o que impede de salvar, em uma frase, ou ""
 */
import { GIVERS, giverOf, nameOf, WAYS, wayOf } from "@/lib/training";
import { lessonProblem, lessonSay } from "@/lib/lessons";
import AVISOS from "@/lib/admin/textos/avisos";
import EMAILS from "@/lib/admin/textos/emails";
import RECUSAS from "@/lib/admin/textos/recusas";
import { BLOCK, DENY, STOP } from "@/lib/admin/reasons";
import { readable, textProblem } from "@/lib/admin/textCheck";
import { email, nomeDaRede, redeCerta, telefone, whatsapp } from "@/lib/config/arrumar";
import { AVISOS as ESCOLHAS, CANAIS } from "@/lib/config/avisos";
import { APOIO, ASSUNTOS_DA_DICA } from "@/lib/config/apoio";
import INICIAL from "@/lib/config/inicial";
import { isOther } from "@/lib/config/listas";
import { isCnpj } from "@/lib/validate";
import { cnpjEscrito, telefoneEscrito } from "@/lib/regras-texto/escrever";
import CONTA_PROPRIA from "@/lib/regras-texto/textos/conta-propria";
import DUVIDAS from "@/lib/regras-texto/textos/duvidas";
import { VERSAO } from "@/lib/regras-texto/textos/meta";
import PRIVACIDADE from "@/lib/regras-texto/textos/privacidade";
import TERMOS from "@/lib/regras-texto/textos/termos";

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const short = (t) => { const v = readable(t).replace(/\[\[(.+?)\]\]/g, "(falta: $1)"); return v.length > 140 ? `${v.slice(0, 137).trim()}…` : v; };
const line = (id, name, from, to) => (from === to ? [] : [{ id, name, from: from || "Vazio", to: to || "Vazio" }]);

/* Listas ------------------------------------------------------------------------------------------------------------------------------ */
/** [id, grupo, nome, onde aparece, só nomes?]. O item desligado some da escolha; quem já usou continua com ele. */
const LIST_ROWS = [
  ["motivos.falta", "Quem trabalha", "Por que faltou", "Quando a pessoa explica uma falta"], ["motivos.acertoDeHoras", "Quem trabalha", "Por que não fez check-in", "Quando a pessoa informa os horários"], ["motivos.entradaNegada", "Quem trabalha", "Não deixaram entrar", "Quando a loja não recebe a pessoa"],
  ["motivos.ganho", "Quem trabalha", "Contestar um valor", "Em Ganhos"], ["motivos.nota", "Quem trabalha", "Contestar uma nota", "No Perfil, em Reputação"], ["opcoes.gastos", "Quem trabalha", "Tipos de gasto", "Em Ganhos, na aba Gastos"], ["opcoes.transporte", "Quem trabalha", "Como a pessoa vai", "No Perfil"], ["opcoes.experiencias", "Quem trabalha", "Experiências", "No Perfil", true], ["camiseta.tamanhos", "Quem trabalha", "Tamanhos da camiseta", "No pedido da camiseta", true],
  ["opcoes.oferece", "Empresas", "O que a loja oferece", "Ao publicar e na missão"], ["opcoes.lembretes", "Empresas", "Aviso de toda missão", "Ao publicar e na missão"], ["opcoes.segmentos", "Empresas", "Tipo de negócio", "No cadastro da empresa"], ["motivos.fatura", "Empresas", "Contestar a fatura", "Em Faturas"], ["motivos.notaDaLoja", "Empresas", "Contestar uma nota", "Em Avaliações"], ["motivos.cancelamento", "Empresas", "Cancelar uma missão", "Ao cancelar. Responder é opcional, e só a sua equipe lê"],
  ["suporte.assuntos.autonomo.suporte", "Suporte", "Assuntos de quem trabalha", "Ao falar com o suporte", true], ["suporte.assuntos.autonomo.problema", "Suporte", "Problemas de quem trabalha", "Ao contar um problema na missão", true], ["suporte.assuntos.empresa.suporte", "Suporte", "Assuntos da empresa", "Ao falar com o suporte", true], ["suporte.assuntos.empresa.problema", "Suporte", "Problemas da empresa", "Ao contar um problema na missão", true],
];
export const LISTS = LIST_ROWS.map(([path, group, name, where, plain = false]) => ({ id: `lista.${path}`, path, group, name, where, plain }));
const at = (o, path) => path.split(".").reduce((x, k) => x?.[k], o);
/** O pedaço de config com o valor no lugar, a partir da primeira chave. */
function place(path, value) {
  const [top, ...rest] = path.split("."), make = (now, keys) => (keys.length ? { ...now, [keys[0]]: make(now?.[keys[0]], keys.slice(1)) } : value);
  return (config) => ({ [top]: make(config[top], rest) });
}
const HAS_OFF = Object.keys(INICIAL.desligados);
export const itemProblem = (name, others, rules) => textProblem(name, { max: 60, neutral: true, ...rules }) || (others.some((o) => o.trim().toLowerCase() === name.trim().toLowerCase()) ? "Já existe um com este nome." : "");
/** Uma lista mudada, item a item, e a ordem. */
export function sayItems(id, list, a, b) {
  const out = [];
  for (const y of b) {
    const x = a.find((i) => i.id === y.id);
    if (!x) out.push({ id: `${id}.${y.id}`, name: `${list}: ${y.name}`, from: "Não existia", to: y.on ? "Ligado" : "Desligado" });
    else { out.push(...line(`${id}.${y.id}.nome`, `${list}: nome`, x.name, y.name), ...line(`${id}.${y.id}`, `${list}: ${y.name}`, x.on ? "Ligado" : "Desligado", y.on ? "Ligado" : "Desligado"));
      for (const [k, n] of [["text", "o que a pessoa lê"], ["hint", "ajuda curta"], ["need", "obrigatório"]]) if (k in y || k in x) out.push(...line(`${id}.${y.id}.${k}`, `${list}, ${y.name}: ${n}`, k === "need" ? (x[k] ? "Sim" : "Não") : short(x[k]), k === "need" ? (y[k] ? "Sim" : "Não") : short(y[k]))); }
  }
  const ids = (l, o) => l.filter((x) => o.some((y) => y.id === x.id)).map((x) => x.id);
  if (!same(ids(a, b), ids(b, a))) out.push({ id: `${id}.ordem`, name: `${list}: ordem`, from: "Como estava", to: "Nova ordem" });
  return out;
}
const listWrong = (name, items, extra) => {
  if (!items.some((i) => i.on)) return `${name}: deixe pelo menos um ligado.`;
  for (const i of items) { const e = itemProblem(i.name, items.filter((x) => x.id !== i.id).map((x) => x.name), extra); if (e) return `${name}, ${i.name || "sem nome"}: ${e}`; }
  return "";
};
/** "Outro" não desliga: sem ele, quem tem um caso diferente ficaria sem saída. As mesmas listas da API (FIXOS, em listas.js). */
const WITH_OTHER = ["motivos.acertoDeHoras", "motivos.entradaNegada", "motivos.ganho", "motivos.fatura", "motivos.falta", "motivos.cancelamento", "opcoes.gastos", "opcoes.segmentos"];
const keep = (path, i) => (WITH_OTHER.includes(path) && isOther([[i.id, i.name, i.code]], i.id) ? { ...i, fixed: true } : i);
const lists = LISTS.map(({ id, path, name, plain }) => [id, {
  name, first: (c) => at(c, path).map((x) => keep(path, Array.isArray(x) ? { id: x[0], name: x[1], on: true, ...(x[2] && { code: x[2] }) } : { id: x, name: x, on: true })),
  patch: (items) => (config) => {
    const on = items.filter((i) => i.on), key = path.split(".").at(-1), off = items.filter((i) => !i.on).map((i) => [i.id, i.name]);
    return { ...place(path, on.map((i) => (plain ? i.name : [i.id, i.name, ...(i.code ? [i.code] : [])])))(config), ...(HAS_OFF.includes(key) && { desligados: { [key]: off } }) };
  },
  say: (a, b) => sayItems(id, name, a, b), wrong: (v, x) => listWrong(name, v, x),
}]);

/* Documentos e recusas ---------------------------------------------------------------------------------------------------------------- */
const ALWAYS = ["identidade", "selfie", "responsavel"], NEVER_OFF = ["procuracao"];
const docs = [["autonomo", "Documentos de quem trabalha"], ["empresa", "Documentos da empresa"]].map(([area, name]) => [`documentos.${area}`, {
  name, first: (c) => c.documentos[area].map((d) => ({ id: d.id, name: d.name, hint: d.hint, text: d.text, on: d.ligado !== false, need: d.exigido, ...(d.photo && { photo: true }), ...(ALWAYS.includes(d.id) ? { fixed: true } : NEVER_OFF.includes(d.id) && { stays: true }) })),
  patch: (items) => (config) => ({ documentos: { [area]: items.map((d) => ({ ...config.documentos[area].find((x) => x.id === d.id), id: d.id, name: d.name, hint: d.hint, text: d.text, ...(d.photo && { photo: true }), ligado: d.on, exigido: d.on && d.need, uso: undefined })) } }),
  say: (a, b) => sayItems(`documentos.${area}`, name, a, b),
  wrong: (v, x) => { for (const d of v) { const e = textProblem(d.name, { max: 60, neutral: true, ...x }) || textProblem(d.hint ?? "", { max: 120, empty: true, neutral: true, ...x }) || textProblem(d.text ?? "", { max: 400, empty: true, neutral: true, ...x }); if (e) return `${d.name || "Documento"}: ${e}`; } return ""; },
}]);
const recusas = ["recusas", { name: "Motivos para recusar um documento", first: () => RECUSAS.map((r) => ({ id: r.id, grupo: r.grupo, name: r.nome, text: r.texto, on: true })), say: (a, b) => sayItems("recusas", "Recusa", a, b), wrong: (v) => (["envio", "fraude"].some((g) => !v.some((x) => x.on && x.grupo === g)) ? "Motivos para recusar: deixe pelo menos um ligado de cada tipo." : v.map((x) => textProblem(x.name, { max: 60 }) || textProblem(x.text, { max: 300, neutral: true })).find(Boolean) || "") }];

/* Contatos, empresa e papéis ---------------------------------------------------------------------------------------------------------- */
export const SOCIALS = ["instagram", "facebook", "linkedin", "tiktok", "youtube"];
const CONTACT = { whatsapp: "WhatsApp", whatsappMensagem: "Mensagem que já vem escrita", telefone: "Telefone", email: "E-mail do suporte", horario: "Horário de atendimento", endereco: "Endereço de atendimento" };
const COMPANY = { razao: "Razão social", cnpj: "CNPJ", endereco: "Endereço da sede", rodape: "Frase do fim do site", papel: "Frase do fim dos papéis", nomeDaTaxa: "Nome da taxa" }, PRIVACY = { encarregado: "Quem cuida dos dados", email: "E-mail de quem cuida dos dados" };
const show = (k, v) => (["whatsapp", "telefone"].includes(k) ? telefoneEscrito(v) : k === "cnpj" ? cnpjEscrito(v) : v);
/** "@pontouniao" vira o endereço inteiro: só o nome do perfil já basta. */
const HOSTS = { instagram: "instagram.com/", facebook: "facebook.com/", linkedin: "linkedin.com/company/", tiktok: "tiktok.com/@", youtube: "youtube.com/@" };
export function socialUrl(net, typed) {
  const t = typed.trim(); if (!t) return "";
  if (/^https:\/\//i.test(t)) return t;
  if (/^(http:\/\/|www\.|[a-z]+\.com\/)/i.test(t)) return `https://${t.replace(/^http:\/\//i, "")}`;
  return /^@?[\w.-]+$/.test(t) ? `https://www.${HOSTS[net]}${t.replace(/^@/, "")}` : t;
}
/** O que não funcionaria para quem toca. Vazio pode: a tela esconde. */
export const contactProblem = (k, v) => (!v ? "" : k === "whatsapp" && !whatsapp(v) ? "Confira o WhatsApp: DDD e número." : k === "telefone" && !telefone(v) ? "Confira o telefone: DDD e número." : k === "email" && !email(v) ? "Confira o e-mail."
  : k === "cnpj" && !isCnpj(v) ? "Confira o CNPJ." : SOCIALS.includes(k) && !redeCerta(k, v) ? `Confira o endereço do ${nomeDaRede(k)}.` : "");
const wrongIn = (v) => Object.entries(v).map(([k, x]) => (typeof x === "string" ? contactProblem(k, x) || (["whatsapp", "telefone", "email", "cnpj", ...SOCIALS].includes(k) ? "" : textProblem(x, { max: 300, empty: true })) : "")).find(Boolean) || "";
const fields = (id, names, name, first, patch, need = []) => [id, { name, password: true, first, patch, say: (a, b) => Object.entries(names).flatMap(([k, n]) => line(`${id}.${k}`, n, show(k, a[k]), show(k, b[k]))), wrong: (v) => wrongIn(v) || need.filter((k) => !v[k]).map((k) => `${names[k]}: escreva alguma coisa.`)[0] || "" }];
const contatos = ["contatos", { name: "Contatos", password: true, first: ({ contatos: { redes, ...c } }) => ({ ...c, redes: Object.fromEntries(redes.map((r) => [r.rede, r.url])) }),
  patch: ({ redes, ...c }) => () => ({ contatos: { ...c, redes: Object.entries(redes).filter(([, url]) => url).map(([rede, url]) => ({ rede, url })) } }),
  say: (a, b) => [...Object.entries(CONTACT).flatMap(([k, n]) => line(`contatos.${k}`, n, show(k, a[k]), show(k, b[k]))), ...SOCIALS.flatMap((r) => line(`contatos.${r}`, nomeDaRede(r), a.redes[r], b.redes[r]))], wrong: ({ redes, ...v }) => wrongIn(v) || wrongIn(redes) }];
/** [id, nome, quem recebe, {dado} que não sai do título] */
export const PAPERS = [["fatura", "Fatura", "Empresa", "mes"], ["comprovante", "Comprovante da fatura", "Empresa"], ["gastos", "Gastos do mês", "Empresa"], ["extrato", "Extrato", "Quem trabalha"], ["informe", "Informe do ano", "Quem trabalha", "ano"], ["pix", "Comprovante de Pix", "Quem trabalha"], ["aceite", "Comprovante de aceite", "Os dois"]];
const papers = PAPERS.map(([id, name, , key]) => [`papel.${id}`, { name, password: true, first: (c) => c.papeis[id], patch: (v) => () => ({ papeis: { [id]: v } }),
  parts: [["titulo", "Título", { max: 60, keys: key ? [key] : [], need: key ? [key] : [] }], ["observacao", "Observação", { max: 300, empty: true }]],
  say: (a, b) => [...line(`papel.${id}.titulo`, `${name}: título`, short(a.titulo), short(b.titulo)), ...line(`papel.${id}.observacao`, `${name}: observação`, a.observacao, b.observacao)] }]);

/* Comunidade -------------------------------------------------------------------------------------------------------------------------- */
const CAN = { publicar: "Pode publicar", ler: "Só lê", nada: "Não entra" };
const COMMUNITY = { publicacaoPassaAntes: "Ler a publicação antes", comentarioPassaAntes: "Ler o comentário antes", comFoto: "Publicar com foto", missoesParaPublicar: "Missões feitas para publicar", suspensa: "Quem está suspenso", verificacao: "Quem está em verificação", desativada: "Quem desativou a conta" };
const LIMITS = { publicacoesPorDia: "Publicações por dia", comentariosPorDia: "Comentários por dia", publicacao: "Tamanho da publicação", comentario: "Tamanho do comentário" };
const yes = (v) => (typeof v === "boolean" ? (v ? "Ligado" : "Desligado") : CAN[v] ?? String(v));
const comunidade = ["comunidade", { name: "Comunidade", first: ({ comunidade: { assuntos, motivos, ...c } }) => c, patch: (v) => () => ({ comunidade: v }),
  say: (a, b) => [...Object.entries(COMMUNITY).flatMap(([k, n]) => line(`comunidade.${k}`, n, yes(a[k]), yes(b[k]))), ...Object.entries(LIMITS).flatMap(([k, n]) => line(`comunidade.${k}`, n, String(a.limites[k]), String(b.limites[k]))), ...line("comunidade.aviso", "Aviso antes de participar", short(a.aviso), short(b.aviso)), ...line("comunidade.combinado", "Combinados", short(a.combinado.join(" ")), short(b.combinado.join(" ")))],
  wrong: (v, { fees }) => [v.aviso, ...v.combinado].map((t) => textProblem(t, { max: 400, neutral: true, fees })).find(Boolean) || "" }];
/** Os motivos que a equipe escolhe e a pessoa lê. O nome sai inteiro no aviso: por isso as 10 letras. Na API: a chave `motivosDaEquipe`, em GET /motivos. */
export const TEAM_LISTS = [["motivosDaEquipe.cadastro", "Não aprovar um cadastro", "Quem lê é a pessoa ou a empresa que se cadastrou", DENY], ["motivosDaEquipe.desativarAutonomo", "Desativar quem trabalha", "Quem lê é a pessoa", STOP.autonomo], ["motivosDaEquipe.desativarEmpresa", "Desativar uma empresa", "Quem lê é a empresa", STOP.empresa], ["motivosDaEquipe.bloquearEmpresa", "Bloquear uma empresa", "Quem lê é a empresa", BLOCK]];
const equipe = TEAM_LISTS.map(([id, name, , first]) => [id, { name: `Motivo de ${name[0].toLowerCase()}${name.slice(1)}`, first: () => first.map(([i, n]) => ({ id: i, name: n, on: true })), say: (a, b) => sayItems(id, name, a, b), wrong: (v, x) => listWrong(name, v, { ...x, min: 10 }) }]);
export const COMMUNITY_LISTS = [["comunidade.assuntos", "Assuntos", "assuntos"], ["comunidade.motivos", "Motivos de denúncia", "motivos"]];
const comunidadeListas = COMMUNITY_LISTS.map(([id, name, key]) => [id, { name, first: (c) => c.comunidade[key].map(([i, n]) => ({ id: i, name: n, on: true })), patch: (v) => () => ({ comunidade: { [key]: v.filter((i) => i.on).map((i) => [i.id, i.name]) } }), say: (a, b) => sayItems(id, name, a, b), wrong: (v, x) => listWrong(name, v, x) }]);

/* Cursos do aplicativo, dicas da equipe e seguro -------------------------------------------------------------------------------------- */
/** Uma coleção mudada, item a item. fields: [[campo, nome na tela, como dizer]] */
const sayRecords = (id, one, key, fields, a, b) => [
  ...b.flatMap((y) => { const x = a.find((i) => i.id === y.id); return x ? fields.flatMap(([k, n, how = short]) => line(`${id}.${y.id}.${k}`, `${one}, ${y[key]}: ${n}`, how(x[k]), how(y[k]))) : [{ id: `${id}.${y.id}`, name: `${one}: ${y[key]}`, from: "Não existia", to: "Criado" }]; }),
  ...a.filter((x) => !b.some((y) => y.id === x.id)).map((x) => ({ id: `${id}.${x.id}`, name: `${one}: ${x[key]}`, from: "Existia", to: "Retirado" })),
];
const firstWrong = (list) => list.find(Boolean) || "", minutes = (n) => `${n} ${n === 1 ? "minuto" : "minutos"}`, lines = (l) => short(l.join(" "));
export const COURSE_LIMITS = { courses: 60, points: 12, point: 300, name: 60, minutes: 120 }, TIP_LIMITS = { tips: 100, title: 60, text: 280 }, COVER_LIMITS = { lines: 10, line: 200, facts: 8, fact: 40, value: 160, note: 300 };
/** Curso que veio com o aplicativo, ou que uma função pede, não sai: a missão que pede ele ficaria presa. */
export const courseStays = (id, roles) => APOIO.cursos.some((c) => c.id === id) || roles.some((r) => r.id === id && r.training);
const lessonsSay = (l) => (l ?? []).map((x) => [`${x.title} (${lessonSay(x)})`, x.name, x.text && `${x.text.length} letras`].filter(Boolean).join(", ")).join(". ");
const cursos = ["cursos", { name: "Cursos do aplicativo", first: (c) => c.apoio.cursos, patch: (v) => () => ({ apoio: { cursos: v } }),
  say: (a, b) => sayRecords("cursos", "Curso", "name", [["name", "nome"], ["minutes", "quanto tempo leva", minutes], ["points", "os cuidados", lines], ["lessons", "as aulas", lessonsSay], ["way", "como a pessoa faz", (v) => nameOf(WAYS, wayOf({ way: v }))], ["by", "quem dá o treinamento", (v) => nameOf(GIVERS, giverOf({ by: v }))], ["card", "carteira de trabalho vale no lugar", (v) => (v === false ? "Não" : "Sim")]], a, b),
  wrong: (v, x = {}) => firstWrong(v.flatMap((c) => [itemProblem(c.name, v.filter((o) => o.id !== c.id).map((o) => o.name), { ...x, max: COURSE_LIMITS.name }), ...c.points.map((p) => textProblem(p, { ...x, max: COURSE_LIMITS.point })), ...(c.lessons ?? []).map((l) => { const e = lessonProblem(l, (t, max) => textProblem(t, { ...x, max })); return e && `Aula ${l.title || "sem nome"}: ${e}`; }), c.way !== "presencial" && !c.points.length && !c.lessons?.length && "Ponha pelo menos uma aula ou um cuidado."].map((e) => e && `Curso ${c.name || "sem nome"}: ${e}`))) }];
const about = (id) => ASSUNTOS_DA_DICA.find(([a]) => a === id)?.[1] ?? "";
const dicas = ["dicas", { name: "Dicas da equipe", first: (c) => c.apoio.dicas, patch: (v) => () => ({ apoio: { dicas: v } }),
  say: (a, b) => sayRecords("dicas", "Dica", "title", [["title", "título"], ["text", "texto"], ["about", "assunto", about]], a, b),
  wrong: (v, x = {}) => (v.length ? firstWrong(v.map((d) => { const e = textProblem(d.title, { ...x, max: TIP_LIMITS.title }) || textProblem(d.text, { ...x, max: TIP_LIMITS.text }); return e && `Dica ${d.title || "sem título"}: ${e}`; })) : "Deixe pelo menos uma dica.") }];
const BLANK_FACT = APOIO.seguro.dados[0][1], facts = (l) => short(l.map((p) => p.join(": ")).join(". "));
const seguro = ["seguro", { name: "Seguro de acidentes", first: (c) => c.apoio.seguro, patch: (v) => () => ({ apoio: { seguro: v } }),
  say: (a, b) => [...line("seguro.valendo", "O seguro está valendo", a.valendo ? "Sim" : "Não", b.valendo ? "Sim" : "Não"), ...[["aviso", "Aviso no alto"], ["passoEmpresa", "O que a empresa lê sobre o pedido"], ["nota", "Observação no fim"]].flatMap(([k, n]) => line(`seguro.${k}`, `Seguro: ${n.toLowerCase()}`, short(a[k]), short(b[k]))),
    ...[["cobre", "o que cobre"], ["naoCobre", "o que não cobre"], ["passos", "como acionar"]].flatMap(([k, n]) => line(`seguro.${k}`, `Seguro: ${n}`, lines(a[k]), lines(b[k]))), ...line("seguro.dados", "Seguro: dados", facts(a.dados), facts(b.dados)), ...((a.imagem || "") === (b.imagem || "") ? [] : [{ id: "seguro.imagem", name: "Seguro: imagem", from: a.imagem ? "A imagem de antes" : "Sem imagem", to: b.imagem ? "Imagem nova" : "Sem imagem" }])],
  wrong: (v, x = {}) => { const t = (text, more) => textProblem(text, { ...x, max: COVER_LIMITS.line, ...more });
    return firstWrong([...v.cobre.map((l) => t(l, { keys: ["seguro_horas"] })), ...[...v.naoCobre, ...v.passos, v.passoEmpresa].map((l) => t(l)), t(v.aviso, { empty: true }), t(v.nota, { empty: true, max: COVER_LIMITS.note }), ...v.dados.flatMap(([n, d]) => [t(n, { max: COVER_LIMITS.fact }), t(d, { max: COVER_LIMITS.value })])].map((e) => e && `Seguro: ${e}`))
      || (v.valendo && v.dados.some(([, d]) => d === BLANK_FACT) ? "Seguro: antes de dizer que está valendo, preencha a seguradora, os valores e o contato." : "") || (v.valendo && v.aviso === APOIO.seguro.aviso ? "Seguro: o aviso no alto ainda diz que não está valendo." : ""); } }];

/* E-mails e avisos -------------------------------------------------------------------------------------------------------------------- */
const texts = (id, name, parts, first) => ({ name, first, parts, say: (a, b) => parts.flatMap(([k, n]) => line(`${id}.${k}`, `${name}: ${n.toLowerCase()}`, short(a[k]), short(b[k]))) });
const emails = Object.entries(EMAILS).map(([id, m]) => [`email.${id}`, texts(`email.${id}`, m.nome, m.partes.map(([k, n, , x = {}]) => [k, n, { max: x.max, keys: x.chaves ?? m.chaves, need: x.pede ?? [], empty: x.vazio, neutral: true }]), () => Object.fromEntries(m.partes.map(([k, , t]) => [k, t])))]);
export const CHANNELS = { sino: "Sino do aplicativo", celular: "Celular", email: "E-mail" };
const PART = { titulo: ["Título", 80], texto: ["Texto", 240], botao: ["Botão", 24] };
const avisos = Object.entries(AVISOS).map(([id, a]) => {
  const free = a.fixo ? [] : a.canais, phone = a.canais.some((c) => c !== "sino") || a.area === "pedaco";
  const base = texts(`aviso.${id}`, a.nome, Object.keys(a.textos).map((k) => [k, PART[k][0], { max: PART[k][1], keys: k === "botao" ? [] : a.chaves, need: k === "texto" ? a.pede : [], neutral: true, phone }]), () => ({ ...a.textos, ...Object.fromEntries(free.map((c) => [c, true])) }));
  return [`aviso.${id}`, { ...base, free, say: (x, y) => [...base.say(x, y), ...free.flatMap((c) => line(`aviso.${id}.${c}`, `${a.nome}: ${CHANNELS[c].toLowerCase()}`, yes(x[c]), yes(y[c])))],
    // O canal some das Configurações da pessoa quando nenhum aviso daquela escolha usa mais ele.
    patch: (_, see) => () => ({ avisos: noticesOf(see) }), wrong: (v) => (a.umFica && free.length && !free.some((c) => v[c]) ? `${a.nome}: deixe pelo menos um caminho ligado. Este aviso muda o dia de quem recebe.` : "") }];
});
export function noticesOf(see) {
  const uses = (area, e, c) => Object.entries(AVISOS).some(([id, a]) => [area, "todos"].includes(a.area) && a.escolha === e && a.canais.includes(c) && (a.fixo || see(`aviso.${id}`)[c]));
  return Object.fromEntries(Object.entries(ESCOLHAS).map(([area, a]) => [area, { canais: a.canais, escolhas: Object.fromEntries(Object.entries(a.escolhas).map(([e, x]) => [e, { ...x, canais: CANAIS.filter((c) => uses(area, e, c)) }])) }]));
}

/* Termos e dúvidas -------------------------------------------------------------------------------------------------------------------- */
export const LEGAL = [["termos", "Termos de uso", TERMOS], ["privacidade", "Política de privacidade", PRIVACIDADE], ["contaPropria", "Trabalho por conta própria", CONTA_PROPRIA]];
/** Cada frase de um texto legal, com o caminho dela: [caminho, onde, frase]. */
export const phrases = (doc) => [["lead", "Abertura", doc.lead], ...doc.summary.map((t, i) => [`summary.${i}`, "Resumo", t]), ...doc.sections.flatMap((s, i) => s.body.flatMap((b, k) => (Array.isArray(b) ? b.map((t, n) => [`sections.${i}.body.${k}.${n}`, s.title, t]) : [[`sections.${i}.body.${k}`, s.title, b]])))];
export const setPhrase = (doc, path, value) => { const go = (o, [k, ...r]) => { const next = Array.isArray(o) ? [...o] : { ...o }; next[k] = r.length ? go(o[k], r) : value; return next; }; return go(doc, path.split(".")); };
/* O que falta preencher: as partes entre [[ ]] de cada frase. */
const GAP = /\[\[(.+?)\]\]/g;
/**
 * As partes que faltam em uma frase: [{ name, sure }]. sure: a frase só espera alguém dizer que está certa, e continua inteira sem a marca.
 * "Limites do bloqueio: [[revisar]]" não é assim: sem a resposta, sobra um pedaço de frase.
 */
export const gapsOf = (text) => [...text.matchAll(GAP)].map((m) => {
  const before = text.slice(0, m.index).trimEnd(), after = text.slice(m.index + m[0].length), last = before.split(/[.!?]\s/).at(-1);
  const closes = /^\s*($|[.;])/.test(after), asks = /^(revisar|confirmar|texto do advogado)/.test(m[1]);
  return { name: m[1], sure: asks && ((closes && before.endsWith(":") && (!/^revisar/.test(m[1]) || last.length > 40)) || /[.!?}]$/.test(before)) };
});
/** A frase com a parte n preenchida. value vazio: tira só a marca, porque a frase já está certa. */
export function fillGap(text, n, value = "") {
  let i = -1;
  return text.replace(/(:?)(\s*)\[\[(.+?)\]\](\.?)/g, (all, colon, space, name, dot) => { i += 1; if (i !== n) return all; const v = value.trim(); return v ? `${colon}${space}${dot ? v.replace(/\.+$/, "") : v}${dot}` : dot; }).trim();
}
export const phraseAt = (doc, path) => path.split(".").reduce((o, k) => o?.[k], doc) ?? "";
const nextVersion = (v) => { const [a, b] = v.split("."); return `${a}.${Number(b) + 1}`; };
/** As frases de um tópico, uma por linha: [{ text, item }]. item: faz parte de uma lista. */
export const linesOf = (body) => body.flatMap((b) => (Array.isArray(b) ? b.map((text) => ({ text, item: true })) : [{ text: b, item: false }]));
/** O caminho de volta: itens seguidos viram uma lista só. */
export const bodyOf = (lines) => lines.reduce((out, { text, item }) => { const last = out.at(-1); return !item ? [...out, text] : Array.isArray(last) ? [...out.slice(0, -1), [...last, text]] : [...out, [text]]; }, []);
/** Os mesmos limites da API (equipe-apoio.constants.js, documento). */
export const LEGAL_MAX = { summary: 15, sections: 60, body: 40, list: 30 };
/** O que mudou entre dois textos: [{ key, where, from, to }]. Tópico é achado pelo código dele: mudar a ordem não conta como texto novo. */
export function legalChanges(a, b) {
  const equal = (x, y) => JSON.stringify(x) === JSON.stringify(y), row = (key, where, from, to) => ({ key, where, from, to });
  const texts = (key, where, x, y) => {
    if (equal(x, y)) return [];
    const was = linesOf(x).map((l) => l.text), is = linesOf(y).map((l) => l.text), out = was.filter((t) => !is.includes(t)), fresh = is.filter((t) => !was.includes(t));
    if (!out.length && !fresh.length) return [row(`${key}.ordem`, where, "Como estava", "Frases em outra ordem ou formato")];
    return Array.from({ length: Math.max(out.length, fresh.length) }, (_, i) => row(`${key}.${i}`, where, out[i] ?? "Não existia", fresh[i] ?? "Tirado"));
  };
  const ids = (d, o) => d.sections.map((s) => s.id).filter((id) => o.sections.some((s) => s.id === id));
  return [
    ...(a.title === b.title ? [] : [row("title", "Nome da página", a.title, b.title)]), ...(a.lead === b.lead ? [] : [row("lead", "Abertura", a.lead, b.lead)]), ...texts("summary", "Resumo", a.summary, b.summary),
    ...a.sections.filter((s) => !b.sections.some((x) => x.id === s.id)).map((s) => row(`${s.id}.saiu`, s.title, "Estava no texto", "Tópico tirado")),
    ...b.sections.flatMap((s) => { const old = a.sections.find((x) => x.id === s.id); return !old ? [row(`${s.id}.novo`, s.title, "Não existia", "Tópico novo")] : [...(old.title === s.title ? [] : [row(`${s.id}.nome`, s.title, old.title, s.title)]), ...texts(s.id, s.title, old.body, s.body)]; }),
    ...(equal(ids(a, b), ids(b, a)) ? [] : [row("ordem", "Ordem dos tópicos", "Como estava", "Nova ordem")]),
  ];
}
/** Os nomes das partes que mudaram, sem repetir. */
export const legalWhere = (a, b) => [...new Set(legalChanges(a, b).map((c) => c.where))];
function legalProblem(v, fees) {
  if (!v.summary.length || !v.sections.length || v.sections.some((s) => !s.body.length)) return "deixe pelo menos uma frase em cada parte.";
  const many = v.sections.find((s) => s.body.length > LEGAL_MAX.body || s.body.some((b) => Array.isArray(b) && b.length > LEGAL_MAX.list));
  if (many) return `${many.title}: ficou com frases demais. Divida em dois tópicos.`;
  if (v.summary.length > LEGAL_MAX.summary || v.sections.length > LEGAL_MAX.sections) return `use até ${LEGAL_MAX.summary} frases no resumo e ${LEGAL_MAX.sections} tópicos.`;
  const t = textProblem(v.title, { max: 80, fees }); if (t) return `nome da página: ${t}`;
  for (const s of v.sections) { const e = textProblem(s.title, { max: 100, keys: keysOfAll, fees }); if (e) return `nome do tópico: ${e}`; }
  for (const [, w, t] of phrases(v)) { const e = textProblem(t, { max: 3000, keys: keysOfAll, fees }); if (e) return `${w}: ${e}`; }
  return "";
}
const legal = LEGAL.map(([id, name, doc]) => [`legal.${id}`, { name, first: () => doc, accept: true, doc: true, ownKeys: true,
  say: (a, b) => legalChanges(a, b).flatMap((c) => line(`legal.${id}.${c.key}`, `${name}, ${c.where}`, short(c.from), short(c.to))),
  wrong: (v, { fees }) => { const e = legalProblem(v, fees); return e && `${name}, ${e}`; } }]);
/** O aviso "Minuta para revisão" no alto dos textos. Sai quando o advogado aprovar e nada faltar preencher. */
const situacao = ["legal.situacao", { name: "Situação dos textos", accept: true, ownKeys: true, first: ({ legal: l }) => ({ minuta: l.minuta }), patch: (v) => () => ({ legal: { minuta: v.minuta } }),
  say: (a, b) => line("legal.situacao", "Situação dos textos", SITUATION(a), SITUATION(b)) }];
const SITUATION = (v) => (v.minuta ? "Minuta para revisão" : "Versão final");
const keysOfAll = [...new Set([TERMOS, PRIVACIDADE, CONTA_PROPRIA].flatMap((d) => phrases(d).flatMap(([, , t]) => [...t.matchAll(/\{([a-z_]+)\}/g)].map((m) => m[1]))))];
/** O que vai para config.textos quando um texto legal muda: o texto, a versão seguinte, a data e o resumo do que mudou para cada área. */
export function legalPatch(changed, config, today, final) {
  const now = config.textos ?? {}, old = now.mudancas ?? { autonomo: [], empresa: [] };
  // A API aceita até 300 letras nesta linha: com muitos tópicos, os últimos viram uma conta.
  const said = (where) => { let n = where.length; while (n > 1 && where.slice(0, n).join(", ").length > 220) n -= 1; const more = where.length - n; return `${where.slice(0, n).join(", ")}${more ? ` e mais ${more}` : ""}`; };
  const entry = (id) => { const [, name] = LEGAL.find(([x]) => x === id), { doc, where } = changed[id]; return { id, doc, row: [doc.title || name, `Mudou em: ${said(where)}. Leia antes de aceitar.`] }; };
  const all = Object.keys(changed).map(entry), rows = (area) => [...(final ? [["Versão final", "Os textos deixaram de ser minuta. Leia antes de aceitar."]] : []), ...all.filter((x) => area === "autonomo" || x.id !== "contaPropria").map((x) => x.row)];
  const merge = (area) => { const fresh = rows(area); return [...fresh, ...old[area].filter(([n]) => !fresh.some(([m]) => m === n))]; }, safe = (l) => (l.length ? l : [["Atualizamos os textos", "Leia antes de aceitar."]]);
  return { ...Object.fromEntries(all.map((x) => [x.id, x.doc])), versao: nextVersion(now.versao || VERSAO), data: new Date(today).toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" }), mudancas: { autonomo: safe(merge("autonomo")), empresa: safe(merge("empresa")) } };
}
const questions = (l) => l.map((x, i) => ({ id: x.id ?? `p${i + 1}`, name: x.q, text: x.a, on: true }));
export const FAQ = [["trabalhar", "Dúvidas de quem trabalha"], ["empresa", "Dúvidas das empresas"]];
export const FAQ_KEYS = Object.fromEntries(FAQ.map(([k]) => [k, [...new Set(DUVIDAS[k].flatMap((x) => [...`${x.q} ${x.a}`.matchAll(/\{([a-z_]+)\}/g)].map((m) => m[1])))]]));
const faq = FAQ.map(([k, name]) => [`duvidas.${k}`, { name, first: () => questions(DUVIDAS[k]), patch: (_, see) => () => ({ textos: { duvidas: Object.fromEntries(FAQ.map(([x]) => [x, see(`duvidas.${x}`).filter((q) => q.on).map((q) => ({ q: q.name, a: q.text }))])) } }),
  say: (a, b) => sayItems(`duvidas.${k}`, name, a, b),
  wrong: (v, { fees }) => { if (!v.some((x) => x.on)) return `${name}: deixe pelo menos uma ligada.`; for (const x of v) { const e = textProblem(x.name, { max: 160, keys: FAQ_KEYS[k], fees }) || textProblem(x.text, { max: 600, keys: FAQ_KEYS[k], fees }); if (e) return `${x.name || name}: ${e}`; } return ""; } }]);

export const CONTENT = Object.fromEntries([...lists, ...docs, recusas, ...equipe, contatos, fields("empresa", COMPANY, "Dados da empresa", (c) => c.empresa, (v) => () => ({ empresa: v }), ["nomeDaTaxa"]), fields("privacidade", PRIVACY, "Privacidade", (c) => c.privacidade, (v) => () => ({ privacidade: v })), ...papers, comunidade, ...comunidadeListas, cursos, dicas, seguro, ...emails, ...avisos, ...legal, situacao, ...faq]);
/** O primeiro problema de um conteúdo. extra: { fees }. */
export function contentProblem(id, value, extra) {
  const c = CONTENT[id], own = c.wrong?.(value, extra); if (own) return own;
  for (const [k, n, limits] of c.parts ?? []) { const e = textProblem(value[k] ?? "", { ...limits, ...extra }); if (e) return `${c.name}, ${n.toLowerCase()}: ${e}`; }
  return "";
}
/** Um código que ninguém vê para um item novo. */
export const newId = (items, name) => { const base = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 30) || "item"; let id = base, n = 2; while (items.some((i) => i.id === id)) id = `${base}-${n++}`; return id; };
export { AVISOS, EMAILS };
