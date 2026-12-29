/** Pessoas e empresas do painel: a lista, a ficha e o que falta para encerrar, no formato que services/admin/contas.js já entrega às telas. */
import { reads as day } from "@/services/live/acoes/admin-dia";
import { reads as cash } from "@/services/live/acoes/admin-dinheiro";
import { resource } from "@/services/live/espiar";
import { jobText, joined, listOf, money, shop, since, words } from "@/services/live/painel";

const E = "/equipe", D = `${E}/dinheiro`, who = (id) => encodeURIComponent(id), list = (v) => (Array.isArray(v) ? v.filter(Boolean) : []);
const PEOPLE = listOf(`${E}/contas?area=autonomo`), SHOPS = listOf(`${E}/contas?area=empresa`), LEAVING = listOf(`${E}/contas?area=empresa&estado=saindo`);
const FILE = resource((area, id) => `${E}/contas/${area}/${who(id)}`, { empty: null }), LEFT = resource((id) => `${E}/empresas/${who(id)}/encerramento`, { empty: null });

const base = (area) => (c) => ({ ...c, area, nome: words(c.nome) || words(c.email) || "Sem nome", foto: words(c.foto), cidade: words(c.cidade), situacao: words(c.situacao) || "ativa", motivo: words(c.motivo), origem: c.origem ?? null, emVerificacao: c.emVerificacao === true, saidaPedidaEm: c.saidaPedidaEm ? since(c.saidaPedidaEm) : null, criadoEm: since(c.criadoEm), bloqueioGuardado: null });
const until = (ate) => (Number.isNaN(Date.parse(ate)) ? null : { ate });
const person = (c) => ({ ...base("autonomo")(c), missoesFeitas: money(c.missoesFeitas), suspensao: until(c.suspensaAte) });
/** Na lista vem só quantas unidades há e o saldo da soma. */
const company = (c) => ({ ...base("empresa")(c), suspensao: null, modo: c.modo === "saldo" ? "saldo" : "fatura", unidades: Array.from({ length: Math.max(0, Math.trunc(money(c.unidades))) }, (_, i) => ({ id: `${c.id}-${i}`, value: i ? 0 : money(c.saldo) })) });
export const pessoasNow = joined([PEOPLE], (r) => r.itens.map(person)), empresasNow = joined([SHOPS], (r) => r.itens.map(company));
export const totalOf = (area) => { const r = (area === "empresa" ? SHOPS : PEOPLE).now(); return Math.max(money(r.total), r.itens.length); };
export const closingsNow = joined([LEAVING], (r) => ({ encerramentos: r.itens.map((c) => ({ id: c.id, conta: c.id, nome: words(c.nome), empresa: { id: c.id, nome: words(c.nome) }, desde: since(c.saidaPedidaEm) })) }));

const none = { itens: [] }, late = (f) => f.state === "vencida";
const bill = (f) => ({ ...f, name: `Fatura de ${words(f.name).toLowerCase()}`, total: money(f.total), left: money(f.falta), vencimento: words(f.vencimento) || since(f.desde).slice(0, 10) });
const mission = (m) => ({ ...m, name: jobText(m), start: money(m.start), hours: money(m.hours), seats: money(m.seats), reservadas: money(m.reservadas), empresa: shop(m.empresa), unidade: { id: m.unidade?.id ?? "", nome: words(m.unidade?.nome) } });
const pix = (p) => ({ ...p, total: money(p.total), date: words(p.date) || since(p.pedidoEm).slice(0, 10) });
const BILLS = listOf((id) => `${D}/faturas?situacao=todas&empresa=${who(id)}`), JOBS = listOf((id) => `${E}/missoes?quando=todas&empresa=${who(id)}`);
const PIX = listOf((id) => `${D}/repasses?situacao=todas&conta=${who(id)}`), MISSES = listOf((id) => `${E}/missoes/faltas?conta=${who(id)}`), LOG = listOf((id) => `${E}/auditoria?alvo=${who(id)}`);
const PAPEL = { dono: "Responsável", gerente: "Gerente", financeiro: "Financeiro" }, NOTE = { aceita: "retirada", retirada: "retirada", negada: "mantida" }, NO_KEY = { tipo: "", texto: "Ainda sem chave" };
const sum = (l, get) => l.reduce((t, x) => t + Math.round(get(x) * 100), 0) / 100;

/** A lista já sabe o nome e a situação: a ficha abre com eles e se completa quando a resposta chega. deed: como uma linha do Registro é lida. */
export function fichaOf(id, deed) {
  const known = empresasNow().find((c) => c.id === id) ?? pessoasNow().find((c) => c.id === id), area = known?.area ?? areaOf(id), f = FILE.now(area, id);
  const c = { ...(known ?? (area === "empresa" ? company : person)({ id })), ...(f && base(area)(f)), bloqueioGuardado: f?.bloqueioGuardado?.origem ? { origem: f.bloqueioGuardado.origem, motivo: words(f.bloqueioGuardado.motivo) } : null };
  const alertas = day.alertsOf?.(id) ?? [], log = (LOG.now(id) ?? none).itens.map(deed);
  if (area === "empresa") {
    const faturas = BILLS.now(id).itens.map(bill), missoes = JOBS.now(id).itens.map(mission), units = f ? list(f.unidades).filter((u) => !u.gone || u.value).map((u) => ({ ...u, name: words(u.name), endereco: words(u.endereco), value: money(u.value), reservado: money(u.reservado) })) : c.unidades.map((u) => ({ ...u, name: "", endereco: "", reservado: 0 }));
    const modo = (f?.modo ?? c.modo) === "saldo" ? "saldo" : "fatura", devolver = c.saidaPedidaEm ? LEFT.now(id)?.devolver : null;
    return { ...c, alertas, missoes, marcadas: missoes.filter((m) => m.state === "proxima" || m.state === "acontecendo"), faturas, vencidas: faturas.filter(late), abertas: faturas.filter((b) => b.state !== "paga"), modo, unidades: units, saldo: modo === "saldo" || devolver ? devolver || sum(units, (u) => u.value) : null, log,
      tipo: words(f?.segmento?.nome), responsavel: words(f?.responsavel), gestores: list(f?.gestores).map((g) => ({ ...g, nome: words(g.nome) || words(g.email), email: words(g.email), papel: PAPEL[g.papel] ?? words(g.papel), vinculo: words(g.vinculo), procuracao: g.procuracao ?? "falta" })) };
  }
  const paid = PIX.now(id).itens.map(pix), key = f?.pix;
  return { ...c, alertas, log, missoes: day.bookingsOf?.(id) ?? { agora: [], futuras: [] }, pix: paid, naFila: money(f?.naFila), semPix: sum(cash.earningsNow(id).itens.filter((x) => !x.preso), (x) => x.valor), voltou: sum(paid.filter((p) => p.situacao === "falhou"), (p) => p.total), retido: money(f?.retido), recebido: money(f?.recebido), missoesFeitas: money(f?.missoesFeitas ?? c.missoesFeitas), faltas: money(f?.faltas), suspensao: f ? until(f.suspensao?.ate) : c.suspensao ?? null,
    funcoes: list(f?.funcoes).map((x) => words(x.nome) || words(x.id)), nota: f?.nota?.quantas ? money(f.nota.media) : null, chave: key?.pix ? { tipo: words(key.tipo), texto: words(key.pix) } : NO_KEY, podeTrocarChave: f?.podeTrocarChave === true,
    cursos: list(f?.cursos).map((x) => ({ id: words(x.id), name: words(x.name) || words(x.id), origem: x.origem ?? null, em: x.em ?? null })),
    listaDeFaltas: MISSES.now(id).itens.map((x) => ({ ...x, place: words(x.place), vez: money(x.vez) || 1, mission: { ...x.mission, name: jobText(x.mission), date: x.mission?.date ?? since(x.marcadaEm).slice(0, 10) } })), notas: list(f?.notasContestadas).map((n) => ({ id: n.id, loja: words(n.loja), motivo: words(n.motivo), nota: { stars: money(n.estrelas) }, ...(NOTE[n.situacao] && { feito: NOTE[n.situacao] }) })) };
}
/** O endereço da página diz a área quando a lista ainda não chegou. */
export const areaOf = (id) => (empresasNow().some((c) => c.id === id) || (window.location.pathname.startsWith("/admin/empresas") && !pessoasNow().some((c) => c.id === id)) ? "empresa" : "autonomo");
/** Fora das duas páginas: só como a empresa está. */
export const contaOf = (id) => { const f = FILE.now("empresa", id); return f ? base("empresa")(f) : { id, area: "empresa", situacao: "ativa" }; };

/** O que segura o encerramento, dito para a equipe. A API escreve para a empresa. [frase, quem resolve] */
const LEFT_SAYS = {
  missao: ["Tem missão marcada ou em andamento", "empresa"], horas: ["Tem horas esperando a confirmação da empresa", "empresa"], gasto: ["A última fatura ainda não fechou", "empresa"], fatura: ["Tem fatura em aberto", "empresa"],
  recarga: ["Tem recarga esperando a sua conferência", "equipe"], contestacao: ["Tem cobrança contestada sem resposta", "equipe"], verificacao: ["A conta está em verificação", "equipe"], bloqueada: ["A empresa está bloqueada", "equipe"], desativada: ["A conta está desativada", "equipe"], saldo: ["Tem saldo para devolver", "equipe"],
};
export function pendingOf(id) {
  const r = LEFT.now(id), all = [...new Set(list(r?.pendencias).map((p) => (p.id === "credito" ? "saldo" : p.id)))];
  // Enquanto a resposta não chega, nunca dizer que não falta nada.
  if (!r) return [{ id: "lendo", texto: "Conferindo o que falta", quem: "equipe" }];
  return all.map((p) => { const [texto, quem] = LEFT_SAYS[p] ?? [words(list(r.pendencias).find((x) => x.id === p)?.texto) || "Ainda falta resolver alguma coisa", "equipe"]; return { id: p, texto, quem, ...(p === "saldo" && money(r.devolver) && { valor: r.devolver }), ...(p === "fatura" && money(r.pagar) && { valor: r.pagar }) }; });
}
export const screens = { "/admin/pessoas": [PEOPLE], "/admin/empresas": [SHOPS] };

const act = (id, what) => `${E}/contas/${areaOf(id)}/${who(id)}/${what}`, close = (id, what = "") => `${E}/empresas/${who(id)}/encerramento${what}`;
const rows = (r) => (r?.area === "empresa" ? [["CNPJ", shop(r).cnpj], ["Razão social", r.razao], ["E-mail", r.email], ["Telefone", r.telefone], ["CPF de quem assina", r.cpfDeQuemAssina]] : [["CPF", r?.cpf], ["E-mail", r?.email], ["Celular", r?.celular], ["Chave Pix", r?.pix?.chave]]).map(([k, v]) => [k, words(v) || "Não informado"]);
export default {
  seeAccount: { send: (id) => ["POST", act(id, "dados")], back: rows, refresh: false },
  stopAccount: { send: (id, motivo) => ["POST", act(id, "situacao"), { situacao: "desativada", motivo: motivo.trim() }] },
  markShirt: { send: (id, recebeu) => ["POST", act(id, "camiseta"), { recebeu }] },
  markCourse: { send: (id, curso, feito) => ["POST", act(id, "curso"), { curso, feito }] },
  resumeAccount: { send: (id) => ["POST", act(id, "situacao"), { situacao: "ativa" }] },
  blockShop: { send: (id, bloquear, motivo) => ["POST", `${D}/empresas/${who(id)}/bloqueio`, { bloquear, motivo: motivo.trim() }] },
  changeKey: { send: (id, { tipo, chave, senha, identidade }) => ["PUT", `${E}/pessoas/${who(id)}/chave-pix`, { tipo: tipo === "telefone" ? "celular" : tipo, ...(tipo !== "cpf" && { chave: chave.trim() }), senha, identidade: identidade.trim() }] },
  giveBack: { send: (id, comprovante) => ["POST", `${E}/empresas/${who(id)}/devolucao`, { valor: LEFT.now(id)?.devolver, comprovante: comprovante.trim() }] },
  finishClosing: { send: (id) => ["POST", close(id, "/concluir")] },
  giveUpClosing: { send: (id) => ["DELETE", close(id)] },
  linkManager: { send: (id, gestor, vinculo, motivo) => ["PUT", `${E}/gestores/${who(gestor)}/vinculo`, { vinculo, motivo: motivo.trim() }] },
};
