/** Admin, dia a dia: cadastros, documentos, verificação, missões, suporte, notas e camisetas. Formato em ./index.js. O que cada campo vira está nas fichas, em Maturacao/paginas/admin-*.md. */
import { resource } from "@/services/live/espiar";
import { docsNow } from "@/lib/docs";
import { stampOf } from "@/lib/admin/requests";
import { addDays, clock, count, known, parse, role, today } from "@/lib/missions";
import { configNow } from "@/services/config";
import { GAIN, reads as cash } from "@/services/live/acoes/admin-dinheiro";
import { cnpjText, inParts, joined, jobText, listOf, longOf, money, since, words, dayIn, whole } from "@/services/live/painel";

const lowNow = () => cash.lowNow();
const jobName = (id) => (known(id) ? role(id).name : id);
const E = "/equipe", list = (x) => (Array.isArray(x) ? x.filter(Boolean) : []), ids = (x) => list(x).map((f) => f.id ?? f);

/* Cadastros, documentos, carteiras, verificação e ligação de gestores */
const SIGNUPS = ["analise", "corrigir", "decididos", "revisao"].map((s) => listOf(`${E}/cadastros?situacao=${s}`));
const PAPERS = [listOf(`${E}/documentos`), listOf(`${E}/documentos?situacao=decididos`)], CARDS = [listOf(`${E}/carteiras`), listOf(`${E}/carteiras?situacao=respondidas`)];
const ALERTS = [listOf(`${E}/alertas?situacao=aberto`), listOf(`${E}/alertas?situacao=decididos`)], LINKS = listOf(`${E}/vinculos`);
const FEITO = { corrigir: "corrigir", recusado: "recusado", aprovado: "aprovado", concluido: "aprovado" }, end = (feito, at) => feito && { feito, decididoEm: since(at) };
const signup = (x) => ({ ...x, area: x.tipo === "empresa" ? "empresa" : "autonomo", conta: x.id, empresa: x.tipo === "empresa", nome: words(x.nome) || words(x.email), foto: words(x.foto), cidade: words(x.cidade), motivo: words(x.motivo), funcoes: ids(x.funcoes), docs: list(x.docs), desde: since(x.enviadoEm), ...(!x.revisao && end(FEITO[x.status], x.decididoEm)) });
const managers = new Set(), managed = (shop, conta) => { if (shop) managers.add(conta); return shop; }; // contas que cuidam de empresa
function paper(d) {
  const shop = managed(d.de?.area === "empresa", d.conta), old = list(d.anteriores)[0];
  const done = d.resultado === "aprovar" || (!d.resultado && d.state === "ok") ? "aprovado" : d.resultado === "recusar" || d.state === "falta" ? "recusado" : "";
  return { ...d, tipo: "documento", name: words(d.name), area: shop ? "empresa" : "autonomo", empresa: shop ? d.de.empresa?.id ?? "" : false, nome: words(shop ? d.de.empresa?.nome : d.de?.nome) || words(d.de?.email), quem: words(d.de?.nome), foto: words(d.foto), motivo: words(d.motivo), desde: since(d.enviadoEm), anterior: old ? { em: since(old.em), arquivo: old } : null, ...(d.state !== "analise" && end(done, d.decididoEm ?? d.enviadoEm)) };
}
const card = (c) => ({ ...c, tipo: "carteira", doc: "carteira", name: "Carteira de trabalho", area: "autonomo", empresa: false, nome: words(c.nome), foto: words(c.foto), motivo: words(c.motivo), funcoes: ids(c.funcoes), aceitas: ids(c.aceitas), desde: since(c.enviadaEm), anterior: c.anterior ? { ...c.anterior, em: since(c.anterior.aceitaEm ? `${c.anterior.aceitaEm}T12:00:00` : c.anterior.arquivo?.em), funcoes: ids(c.anterior.aceitas) } : null, ...end({ aceita: "aprovado", recusada: "recusado" }[c.situacao], c.decididaEm) });
const alert = (a) => ({ ...a, empresa: managed(a.area === "empresa", a.conta) ? a.empresa : null, nome: words(a.nome), foto: words(a.foto), docNome: words(a.docNome) || (a.origem === "carteira" ? "Carteira de trabalho" : "Documento"), nota: words(a.nota), decisaoNota: words(a.decisaoNota), funcoes: ids(a.funcoes), desde: since(a.abertoEm), abertoEm: since(a.abertoEm), anterior: a.anterior ? { ...a.anterior, em: since(a.anterior.em) } : null, ...(a.situacao !== "aberto" && end(a.situacao, a.decididoEm)) });
const tie = (v) => ({ ...v, gestor: v.id, nome: words(v.nome) || words(v.email), email: words(v.email), papel: words(v.papel) || "Gestor", empresa: { id: v.empresa?.id ?? "", nome: words(v.empresa?.nome) }, desde: since(v.desde) });
const rows = (r, make) => r.itens.map(make), both = ([a, b], make) => [...rows(a, make), ...rows(b, make)];
const cadastrosNow = joined([...SIGNUPS, ...PAPERS, ...CARDS, ...ALERTS, LINKS], (a, b, c, revisoes, d1, d2, c1, c2, a1, a2, v) => ({ cadastros: [a, b, c].flatMap((r) => rows(r, signup)), revisoes: rows(revisoes, signup), documentos: both([d1, d2], paper), carteiras: both([c1, c2], card), alertas: both([a1, a2], alert), vinculos: rows(v, tie) }));

/* O que a ficha de uma conta lê. id: o da pessoa ou o da empresa. */
const who = (id) => encodeURIComponent(id), PAPERS_OF = listOf((id) => `${E}/documentos?situacao=todos&conta=${who(id)}`), CARDS_OF = listOf((id) => `${E}/carteiras?situacao=todas&conta=${who(id)}`), ALERTS_OF = listOf((id) => `${E}/alertas?conta=${who(id)}`);
/** Pedido que a pessoa ainda não atendeu não é documento enviado: aparece em "Você pediu". */
const papersFor = (id) => (id ? [...PAPERS_OF.now(id).itens.filter((d) => d.enviadoEm).map(paper), ...CARDS_OF.now(id).itens.map(card)] : []);
const askedFor = (id) => (id ? PAPERS_OF.now(id).itens.filter((d) => d.pedido && d.state === "falta" && !d.enviadoEm).map((d) => ({ ...d, quem: id, area: d.de?.area, documento: words(d.name), motivo: words(d.motivo), ate: words(d.ate) })) : []);
const alertsOf = (id) => (id ? ALERTS_OF.now(id).itens.map(alert) : []);
const HOLDING = joined(ALERTS, (a, b) => new Set(both([a, b], alert).filter((x) => x.situacao !== "limpo" && x.trava).map((x) => x.empresa || x.conta)));
const TO_ALL = listOf(`${E}/documentos/para-todos`);
const askedAll = () => TO_ALL.now().itens.filter((p) => !p.terminadoEm).map((p) => ({ ...p, quem: null, documento: words(p.nome) || words(p.documento), motivo: words(p.motivo) }));
const BOOKED = resource((id) => `${E}/pessoas/${who(id)}/reservas`, { empty: { agora: [], futuras: [] } });
const booking = (r) => ({ ...r, role: jobText(r), place: words(r.place), unit: words(r.unit), start: money(r.start), hours: money(r.hours), phone: words(r.contact?.phone), confirmou: r.status === "confirmada" });
/** Só pessoa tem reserva: quem cuida de empresa não é perguntado. vem: ainda não chegou; falhou: não deu para ler. Nos dois, a tela não pode dizer que não há nenhuma. */
const bookingsOf = (id) => { const { agora, futuras } = id && !managers.has(id) ? BOOKED.now(id) : {}; const s = id && !managers.has(id) ? BOOKED.state(id) : {}; return { agora: list(agora).map(booking), futuras: list(futuras).map(booking), ...(s.loading && { vem: true }), ...(s.error && { falhou: true }) }; };

/* Missões e casos */
const MISSIONS = ["hoje", "depois"].map((q) => listOf(`${E}/missoes?quando=${q}`)), OPEN_CASES = ["horas", "negadas", "suspensoes"].map((q) => listOf(`${E}/missoes/${q}`)), DECIDED = listOf(`${E}/missoes/decididos`), MISSED = listOf(`${E}/missoes/faltas`);
const mission = (m) => ({ ...m, date: dayIn(m.date), name: jobText(m), empresa: { ...m.empresa, nome: words(m.empresa?.nome) }, unidade: { ...m.unidade, nome: words(m.unidade?.nome) }, semCheckin: list(m.semCheckin), equipe: list(m.equipe), ...Object.fromEntries(["start", "hours", "rate", "seats", "reservadas", "feitas", "faltas", "chegaram", "taxa"].map((k) => [k, money(m[k])])), cancelamento: m.cancelamento ?? null });
/** As passadas são a história inteira de todas as lojas: vêm página por página, com o filtro, a busca e as contas feitas pela API. */
const PAST = longOf((q) => `${E}/missoes?resumo=true&${q}`, (m) => mission(m)), PAST_KIND = { todas: "quando=passadas", faltas: "quando=passadas&comFalta=true", canceladas: "quando=canceladas" };
const pastNow = (kind, query = "") => {
  const all = PAST.now(PAST_KIND.todas), r = PAST.now(`${PAST_KIND[kind] ?? PAST_KIND.todas}${query.trim() ? `&busca=${encodeURIComponent(query.trim())}` : ""}`);
  return all && r && { itens: r.itens, resumo: r.resumo ?? {}, todas: { ...all.resumo, todas: money(all.total) }, known: PAST.known };
};
const missoesNow = joined(MISSIONS, (...all) => [...new Map(all.flatMap((r) => r.itens).filter((m) => m.date).map((m) => [m.id, mission(m)])).values()]);
const TYPE = { horas: "horas", negadas: "entrada", suspensoes: "falta", faltas: "falta" }, side = (s, m) => ({ ...s, from: words(s?.from) || clock(m.start), to: words(s?.to) || clock(m.start + (money(s?.hours) || m.hours)), hours: money(s?.hours), text: words(s?.text) });
/** Um caso, aberto ou decidido, com os dois lados. */
function caseOf(tipo, x) {
  const m = mission(x.mission ?? {}), caso = tipo === "horas" ? { ...x.caso, ...side(x.caso, m), offer: side(x.caso?.offer, m) } : { ...x.caso, text: words(x.caso?.text), reply: words(x.caso?.reply) };
  return { ...x, tipo: TYPE[tipo], conta: x.person?.id ?? "", nome: words(x.person?.name) || "Sem nome", foto: words(x.foto), place: words(x.place), unit: words(x.unit), motivo: words(x.motivo), caso, mission: m, desde: since(x.desde), vez: tipo === "negadas" ? money(x.faltasRecentes) + 1 : money(x.vez), pausa: x.suspensaoPrevista?.dias, suspensao: x.suspensao ?? null };
}
const HOW = { horas: ["pessoa", "loja", "outro"], negadas: ["certa", "falta"], suspensoes: ["aceitar", "negar", "desfeita"] };
/** O decidido de cada tipo. Falta desfeita pela equipe fica em Faltas, e não na lista de casos, como na demonstração. */
const casosNow = joined([...OPEN_CASES, DECIDED], (h, n, s, done) => Object.fromEntries([["horas", h], ["negadas", n], ["suspensoes", s]].map(([tipo, open]) => [tipo, [...open.itens.map((x) => caseOf(tipo, x)), ...done.itens.filter((x) => x.tipo === tipo && HOW[tipo].includes(x.decisao)).map((x) => ({ ...caseOf(tipo, x), ...end(x.decisao, x.decididoEm), ...(x.horas && { horas: side(x.horas, mission(x.mission ?? {})) }) }))]])));
const ONE_MISS = resource((id) => `${E}/missoes/faltas/${who(id)}`, { empty: null });
/** O saldo e a outra suspensão vêm só quando a folha abre. Em fatura não há saldo: o lugar entra na conta da loja. */
const faltasNow = joined([MISSED], (r) => r.itens.map((f) => ({ ...caseOf("faltas", f), caso: undefined, marcadaEm: since(f.marcadaEm), justificativa: f.justificativa ?? null,
  get cobra() { return money(ONE_MISS.now(f.id)?.valorDoLugar); }, /* null: a missão é por fatura, e a loja não tem saldo para mostrar. */ get saldo() { const d = ONE_MISS.now(f.id); return d ? d.saldo ?? null : 0; }, get outraSuspensao() { return ONE_MISS.now(f.id)?.outraSuspensao ?? null; } })));
const PLACE = { presente: "trabalhando" }, KNOWN = ["reservada", "confirmada", "trabalhando", "finalizada", "cancelada", "falta", "analise", "barrada"];
/** A equipe de uma missão: primeiro quem não chegou e quem tem caso. */
function peopleOf(m) {
  const late = new Map(m.semCheckin.map((p) => [p.conta, p])), cases = casesById();
  const rows = m.equipe.map((p) => { const w = late.get(p.conta), st = m.state === "cancelada" ? "cancelada" : PLACE[p.status] ?? p.status; return { ...p, nome: words(p.nome) || "Sem nome", status: w ? "atrasada" : KNOWN.includes(st) ? st : "confirmada", minutos: w?.minutos, caso: cases.has(p.caso) ? p.caso : "" }; });
  const first = (p) => (p.status === "atrasada" ? 0 : ["falta", "analise", "barrada"].includes(p.status) ? 1 : 2);
  return rows.sort((a, b) => first(a) - first(b));
}
const casesById = joined(OPEN_CASES.slice(0, 2), (a, b) => new Set([...a.itens, ...b.itens].map((x) => x.id)));
/** O que já aconteceu na missão, do mais novo ao mais antigo. */
function historyOf(m, team) {
  const start = parse(m.date).getTime() + m.start * 36e5, stop = start + m.hours * 36e5, now = Date.now(), out = [], time = (v) => Date.parse(v ?? "");
  if (time(m.publicadaEm)) out.push({ id: "pub", title: "A loja publicou", at: time(m.publicadaEm) });
  if (m.reservadas && time(m.ultimaReservaEm)) out.push({ id: "res", title: m.reservadas === m.seats ? "Todos os lugares reservados" : `${count(m.reservadas, "lugar reservado", "lugares reservados")} de ${m.seats}`, at: time(m.ultimaReservaEm) });
  if (m.state === "cancelada") { if (time(m.cancelamento?.em)) out.push({ id: "off", title: "Missão cancelada", text: m.cancelamento.por ? `Por ${m.cancelamento.por}` : "", at: time(m.cancelamento.em) }); } else {
    if (start <= now) out.push({ id: "on", title: "Começou", text: m.chegaram ? `${count(m.chegaram, "pessoa fez", "pessoas fizeram")} check-in` : "Ninguém fez check-in", at: start });
    if (stop <= now) out.push({ id: "end", title: "Terminou", text: m.feitas ? count(m.feitas, "pessoa trabalhou", "pessoas trabalharam") : "Ninguém trabalhou", at: stop });
    for (const p of team) if (p.status === "falta") out.push({ id: `f${p.conta}`, title: "Falta registrada", text: p.nome, at: time(faltasNow().find((f) => f.id === p.caso || (f.mission.id === m.id && f.conta === p.conta))?.marcadaEm) || stop });
  }
  return out.sort((a, b) => b.at - a.at);
}

/* Suporte, notas e camisetas */
const ASKED = listOf(`${E}/pedidos?situacao=todos&ordem=recentes`), BOX = { suporte: ["suporte", "suporte"], lgpd: ["dados", "lgpd"], seguro: ["acidente", "seguro"], conta: ["conta", "contas"] };
const talk = (m) => ({ ...m, texto: words(m.texto), anexos: list(m.anexos) }), dayHour = (v) => (/^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(v ?? "") ? v : stampOf(since(v)));
const requestsNow = joined([ASKED], (r) => r.itens.map((p) => {
  const [tipoDaCaixa, fila] = BOX[p.grupo] ?? BOX.suporte, chegou = dayHour(p.chegou ?? p.criadoEm), state = p.de?.situacao;
  return { ...p, tipoDaCaixa, fila, nome: words(p.de?.nome) || words(p.de?.email) || "Sem nome", conta: p.de?.id, foto: words(p.foto), assunto: words(p.assunto) || "Sem assunto", texto: words(p.texto), onde: words(p.onde), desde: since(p.esperaDesde ?? p.criadoEm), mudouEm: since(p.atualizadoEm), data: chegou, anexos: list(p.anexos), conversa: list(p.conversa).map((m) => ({ ...talk(m), em: dayHour(m.em) })),
    de: { ...p.de, celular: words(p.de?.celular), email: words(p.de?.email) }, ...(tipoDaCaixa === "dados" && { prazo: p.prazo || addDays(chegou.slice(0, 10), configNow().limites.prazoDosDados) }), ...(tipoDaCaixa === "conta" && ["inativada", "desativada"].includes(state) && { situacaoDaConta: state }) };
}));
const RATED = [listOf(`${E}/avaliacoes`), listOf(`${E}/avaliacoes?situacao=decididas`)], RULED = { aceita: "retirada", negada: "mantida" };
const notesNow = joined(RATED, (a, b) => [...a.itens, ...b.itens].map((n) => ({ ...n, quem: n.quem === "loja" ? "loja" : "pessoa", pessoa: words(n.pessoa) || "Sem nome", loja: words(n.loja) || "Sem nome", foto: words(n.foto), motivo: words(n.motivo), texto: words(n.texto), resposta: words(n.resposta), name: jobText(n), date: dayIn(n.date) || today(), desde: since(n.em), nota: { stars: money(n.nota?.stars), text: words(n.nota?.text) }, ...(RULED[n.situacao] && { feito: RULED[n.situacao] }) })));
/** A conta é da API: ela sabe todas as notas de quem contestou. */
const averages = ({ media }) => ({ antes: media?.quantas ? media.nota : null, quantas: money(media?.quantas), depois: media?.semEsta?.quantas ? media.semEsta.nota : null });
const STEPS = ["pagamento", "analise", "pedida", "separada", "pronta", "entregue", "recusada"], SHIRTS = STEPS.map((s) => listOf(`${E}/camisetas?estado=${s}`));
const shirtsNow = joined(SHIRTS, (...all) => all.flatMap((r) => r.itens).map((c) => ({ ...c, nome: words(c.de?.nome) || "Sem nome", conta: c.de?.id, foto: words(c.foto), prova: c.arquivo || c.comprovante ? { endereco: c.arquivo || c.comprovante } : null, tamanho: words(c.tamanho) || (c.modo === "foto" ? "" : "não informado"), motivo: words(c.motivo), endereco: words(c.endereco), desde: since(c.pedidaEm) })));

/* O Início, e as filas que o menu mostra em todas as páginas */
const QUEUES = resource(`${E}/filas`, { empty: { filas: {} }, map: whole("filas") }), LINES = resource(`${E}/agenda`, { empty: { itens: [] } }), PANEL = resource(`${E}/painel`, { empty: {} }), CASH = resource(`${E}/dinheiro/caixa`, { empty: {} }), WEEK = resource(`${E}/dinheiro/repasses/semana`, { empty: {} }), DEEDS = resource(`${E}/auditoria?limite=7`, { empty: { itens: [] } });
const isDay = (d) => /^\d{4}-\d\d-\d\d$/.test(d) && !Number.isNaN(Date.parse(d));
const NONE = {}, zeros = (o, keys) => ({ ...o, ...Object.fromEntries(keys.map((k) => [k, money(o?.[k])])) }), score = (n) => (Number.isFinite(n) ? n : null);
const cleanQueues = (r) => Object.fromEntries(Object.entries(r.filas ?? NONE).filter(([, q]) => q && typeof q === "object").map(([id, q]) => [id, { ...q, quantos: money(q.quantos), ...("desde" in q && { desde: q.desde && since(q.desde) }), ...("total" in q && { total: money(q.total) }) }]));
/** Cada parte é lida só quando a tela a usa: o menu usa só as filas. */
const homeNow = joined([QUEUES], (queues) => ({
  filas: cleanQueues(queues),
  get itens() { return list(LINES.now().itens).map((l) => { const nomes = list(l.nomes).map(words).filter(Boolean); return { ...l, nomes: nomes.length ? nomes : ["Sem nome"] }; }); },
  get periodo() { const p = PANEL.now().periodo; return isDay(p?.de) && isDay(p.ate) && p.de <= p.ate ? p : { de: addDays(today(), -29), ate: today() }; },
  get missoes() { return MISSIONS[0].now().itens.filter((m) => m.date).map(mission); },
  get hoje() { const h = PANEL.now().hoje; return { ...zeros(h, ["missoes", "acontecendo", "vagasAbertas"]), semCheckin: zeros(h?.semCheckin, ["missoes", "pessoas"]) }; },
  get numeros() { const m = PANEL.now().missoes; return { ...m, preenchimento: score(m?.preenchimento), presenca: score(m?.presenca), notaPessoas: score(m?.notaPessoas), notaLojas: score(m?.notaLojas) }; },
  get contas() { return zeros(PANEL.now().contas, ["autonomos", "autonomosNovos", "empresas", "empresasNovas"]); },
  get porDia() { return list(PANEL.now().porDia).filter((d) => isDay(d.dia)).map((d) => zeros(d, ["missoes", "feitas"])); },
  get tarefasComFalha() { return list(PANEL.now().tarefasComFalha).map((t) => ({ ...t, nome: words(t.titulo) || words(t.nome) })); },
  get semana() { const w = WEEK.now(); return { ...w, proximo: w.proximo ?? null, semChave: list(w.semChave).map((p) => zeros(p, ["total"])) }; },
  get caixa() { const c = CASH.now(); return { empresas: zeros(c.empresas, ["saldo", "quantas", "devendo", "reservado"]), pessoas: zeros(c.pessoas, ["total", "confirmado", "naFila", "retido"]), naoESeu: money(c.naoESeu) }; },
  get conta() { const c = PANEL.now().conta; return { comeco: money(c?.comeco), entrou: zeros(c?.entrou, ["total", "recargas", "faturas", "adicionado", "correcoes"]), saiu: zeros(c?.saiu, ["total", "pix", "empresas"]), fim: money(c?.fim) }; },
  get baixos() { return lowNow(); },
  get ganho() { const g = GAIN.now(); return { ...g, total: money(g.total), missoes: zeros(g.missoes, ["taxa", "quantas"]), antecipacoes: zeros(g.antecipacoes, ["taxa", "quantas"]), previsto: zeros(g.previsto, ["taxa", "missoes"]), empresas: { total: money(g.empresas?.total), itens: list(g.empresas?.itens).slice(0, 5).map((e) => ({ ...zeros(e, ["taxa", "missoes"]), nome: words(e.nome) })) } }; },
  get acoes() { return list(DEEDS.now().itens).slice(0, 7).map((a) => ({ ...a, acao: words(a.acao), nome: words(a.nome), quem: { ...a.quem, id: words(a.quem?.id), email: words(a.quem?.email) }, em: since(a.em), detalhe: { ...a.detalhe, centavos: Number.isFinite(a.valor) ? Math.round(a.valor * 100) : undefined } })); },
}));

/* O que a equipe faz nestas páginas */
const at = (what, id, act) => `${E}/${what}/${who(id)}${act ? `/${act}` : ""}`, trim = (t) => words(t).trim();
const every = () => Object.values(cadastrosNow()).flat(), itemOf = (id) => every().find((x) => x.id === id) ?? {};
const gone = (message) => Object.assign(new Error(message), { code: "nao-existe", status: 404 }), changed = (message) => Object.assign(new Error(message), { code: "ja-decidido", status: 409 });
const full = (rowsOf) => rowsOf.filter(([, v]) => v).map(([k, v]) => [k, String(v)]), longDay = (d) => (/^\d{4}-\d\d-\d\d/.test(d ?? "") ? d.slice(0, 10).split("-").reverse().join("/") : "");
const address = (d) => [[d.rua, d.numero, d.complemento].filter(Boolean).join(", "), d.bairro, [d.cidade, d.uf].filter(Boolean).join(", "), d.cep].filter(Boolean).join(". ");
/** O cadastro por extenso, com os arquivos. Cada consulta fica registrada na API. */
function signupRows(r) {
  const d = r.dados ?? {};
  const all = r.tipo === "empresa"
    ? [["Razão social", d.razao], ["Nome", d.nome], ["CNPJ", cnpjText(r.cnpj)], ["Tipo de negócio", d.segmento], ["Telefone", d.telefone], ["E-mail", r.email], ["Quem assina", d.respNome], ["CPF de quem assina", d.respCpf], ["Ligação com a empresa", { procurador: "Procurador", socio: "Sócio" }[d.vinculo]], ["Primeira unidade", d.unidade], ["Endereço", address(d)]]
    : [["Nome completo", d.nome], ["CPF", r.cpf], ["Nascimento", longDay(d.nascimento)], ["Nome da mãe", d.semMae ? "Não consta" : d.mae], ["Celular", d.celular], ["E-mail", r.email], ["Endereço", address(d)], ["Funções que escolheu", list(d.funcoes).map(jobName).join(", ")]];
  return Object.assign(full(all), { arquivos: r.arquivos ?? {} });
}
const accountRows = (x, r) => full(x.area === "empresa" ? [["Razão social", r.razao], ["CNPJ", cnpjText(r.cnpj)], ["E-mail", r.email], ["Telefone", r.telefone], ["CPF de quem assina", r.cpfDeQuemAssina]] : [["Nome completo", x.nome], ["CPF", r.cpf], ["E-mail", r.email], ["Celular", r.celular]]);
async function seeSignup(call, id) {
  const x = itemOf(id);
  if (x.docs) return signupRows(await call("GET", at("cadastros", id)));
  if (!x.id) throw gone("Este item não está mais aqui. Volte para a lista.");
  return accountRows(x, await call("POST", `${E}/contas/${x.area}/${who(x.empresa || x.conta)}/dados`));
}
/** O endereço de agora dos arquivos de um item, para a folha que ficou aberta: { novo: { doc: arquivo }, antes: { doc: arquivo } }. */
async function renewFiles(call, x) {
  if (x.docs) return { novo: (await call("GET", at("cadastros", x.id))).arquivos ?? {}, antes: {} };
  const [path, make] = x.abertoEm ? [`${E}/alertas?conta=${who(x.empresa || x.conta)}`, alert] : x.tipo === "carteira" ? [`${E}/carteiras?situacao=todas&conta=${who(x.conta)}`, card] : [`${E}/documentos?situacao=todos&conta=${who(x.conta)}`, paper];
  const found = list((await call("GET", `${path}&limite=100`)).itens).find((y) => y.id === x.id), now = found && make(found);
  return { novo: { [x.doc]: now?.arquivo }, antes: { [x.doc]: now?.anterior?.arquivo } };
}
/** Cancela em partes de 100 e conta o que não deu. */
async function dropBookings(call, conta, picked, began) {
  let r;
  try { r = await inParts(picked, async (reservas) => { const a = await call("POST", at("pessoas", conta, "reservas/cancelar"), { reservas, motivo: "Conta em verificação" }); return { feitos: a.canceladas, falhas: a.naoDeu }; }); } catch (e) { if (!began) throw e; r = { feitos: [], falhas: picked }; }
  const n = r.falhas.length;
  if (n) throw changed(`${began ? "A verificação foi aberta, mas" : r.feitos.length ? "Uma parte foi cancelada, mas" : "Nada foi cancelado:"} ${n === 1 ? "1 missão continua marcada" : `${n} missões continuam marcadas`}. ${words(r.falhas[0].texto)} ${began ? "Abra a conta em Verificação para ver e cancelar." : "Veja o que ainda dá para cancelar."}`.replace(/ {2,}/g, " "));
}
/** O pedido a uma empresa vai para quem responde por ela. */
async function askPaper(call, { area, quem, documento, motivo, dias }) {
  const ate = addDays(today(), dias), text = trim(motivo);
  if (!quem) return call("POST", `${E}/documentos/para-todos`, { area, documento: docsNow(area).find((d) => d.name === documento)?.id ?? documento, motivo: text, ate });
  let conta = quem;
  if (area === "empresa") { conta = list((await call("GET", at("contas/empresa", quem))).gestores).find((g) => g.papel === "dono" && g.conta)?.conta; if (!conta) throw Object.assign(new Error("Nenhum responsável por esta empresa entrou no aplicativo ainda. Fale com ela por telefone ou e-mail."), { code: "nao-responsavel", status: 422 }); }
  return call("POST", at("contas", conta, "documentos"), { documento, motivo: text, ate });
}

export default {
  seeSignup: { refresh: false, run: seeSignup }, renewFiles: { refresh: false, run: renewFiles },
  approveSignup: { send: (id) => ["POST", at("cadastros", id, "decisao"), { decisao: "aprovar" }] },
  denySignup: { send: (id, motivo) => ["POST", at("cadastros", id, "decisao"), { decisao: "recusar", motivo: trim(motivo) }] },
  fixSignup: { send: (id, fixes) => { const names = Object.fromEntries(itemOf(id).docs ?? []), items = Object.keys(fixes); return ["POST", at("cadastros", id, "decisao"), { decisao: "corrigir", corrigir: items, motivos: fixes, motivo: items.map((k) => `${names[k] ?? k}: ${fixes[k].replace(/^./, (c) => c.toLowerCase())}`).join(". ") }]; } },
  approvePaper: { send: (id, funcoes) => { const x = itemOf(id); return x.tipo === "carteira" ? ["POST", at("carteiras", id, "decisao"), { decisao: "aceitar", funcoes }] : ["POST", at("documentos", id, "decisao"), { decisao: "aprovar", ...(x.arquivo?.id && { arquivo: x.arquivo.id }) }]; } },
  /** O texto que a pessoa lê é o do motivo, em Sistema: a API junta sozinha. */
  refusePaper: { send: (id, recusa) => { const x = itemOf(id), card = x.tipo === "carteira"; return ["POST", at(card ? "carteiras" : "documentos", id, "decisao"), { decisao: "recusar", recusa, ...(!card && x.arquivo?.id && { arquivo: x.arquivo.id }) }]; } },
  suspectPaper: { run: async (call, id, { recusa, nota, reservas = [] }) => {
    const x = itemOf(id), card = x.tipo === "carteira";
    await call("POST", at(card ? "carteiras" : "documentos", id, "decisao"), { decisao: "recusar", recusa, nota: trim(nota), ...(!card && x.arquivo?.id && { arquivo: x.arquivo.id }) });
    if (reservas.length) await dropBookings(call, x.conta, reservas, true);
  } },
  cancelBookings: { run: (call, conta, picked) => dropBookings(call, conta, picked, false) },
  decideAlert: { send: (id, { decisao, nota, aceitar = false, funcoes = [] }) => ["POST", at("alertas", id, "decisao"), { decisao, nota: trim(nota), ...(decisao === "limpar" && { aceitar, ...(aceitar && funcoes.length && { funcoes }) }) }] },
  setLink: { send: (id, vinculo, motivo) => ["PUT", at("gestores", id, "vinculo"), { vinculo, motivo: trim(motivo) }] },
  askPaper: { run: askPaper },
  decideHours: { send: (id, way, motivo, from, to) => ["POST", at("missoes/horas", id, "decisao"), { decisao: way, motivo: trim(motivo), ...(way === "outro" && { from, to }) }] },
  decideDenied: { send: (id, way, motivo) => ["POST", at("missoes/negadas", id, "decisao"), { decisao: way, motivo: trim(motivo) }] },
  decideExcuse: { send: (id, way, motivo) => ["POST", at("missoes/suspensoes", id, "decisao"), { decisao: way, motivo: trim(motivo) }] },
  undoAbsence: { send: (id, motivo) => ["POST", at("missoes/faltas", id, "desfazer"), { motivo: trim(motivo) }] },
  replyRequest: { send: (id, texto, anexos = []) => ["POST", at("pedidos", id, "mensagens"), { ...(trim(texto) && { texto: trim(texto) }), ...(anexos.length && { anexos: anexos.map((a) => a.id) }) }] },
  closeRequest: { send: (id) => ["PATCH", at("pedidos", id), { situacao: "encerrado" }] },
  decideReview: { send: (id, aceita, motivo) => ["POST", at("revisoes", id, "decisao"), { aceita, resposta: trim(motivo), encerrar: true }] },
  decideNote: { send: (id, aceita, resposta) => ["POST", at("avaliacoes", id, "decisao"), { aceita, resposta: trim(resposta) }] },
  confirmShirtPix: { send: (id) => ["PATCH", at("camisetas", id), { estado: "pedida" }] },
  moveShirts: { run: async (call, picked, estado) => { const r = await inParts([...new Set(picked)], (camisetas) => call("POST", `${E}/camisetas/etapa`, { camisetas, estado })); return { feitas: r.feitos, falhas: r.falhas.map((f) => f.id) }; } },
  refuseShirt: { send: (id, motivo) => ["PATCH", at("camisetas", id), { estado: "recusada", motivo: trim(motivo) }] },
};
export const fields = [];
export const reads = { pastNow, cadastrosNow, papersFor, askedFor, askedAll, alertsOf, checkingIds: HOLDING, bookingsOf, othersOf: (a) => money(a.outros), privateOf: () => [], missoesNow, casosNow, faltasNow, peopleOf, historyOf, requestsNow, notesNow, shirtsNow, averages, homeOf: homeNow };
export const screens = { "/admin/cadastros": SIGNUPS, "/admin/documentos": [...PAPERS, ...CARDS, TO_ALL], "/admin/verificacao": [...ALERTS, LINKS],
  "/admin": [QUEUES, LINES, PANEL, MISSIONS[0], CASH, WEEK, GAIN, DEEDS], "/admin/missoes": [...MISSIONS, { state: () => PAST.state(PAST_KIND.todas) }], "/admin/missoes/decidir": [...OPEN_CASES, DECIDED, MISSED], "/admin/suporte": [ASKED, QUEUES], "/admin/notas": RATED, "/admin/camisetas": SHIRTS };
