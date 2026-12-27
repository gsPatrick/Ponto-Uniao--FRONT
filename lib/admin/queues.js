/**
 * As filas de GET /v1/equipe/filas, na língua do admin.
 * lado: "dinheiro" (cartão do alto) ou "gente" (Precisa de você). aviso: qual escolha de Configurações manda no sino.
 * dentro: já contada em outra fila; aparece, mas não soma.
 */
export const QUEUES = [
  { id: "pixDaSemana", faz: "Fazer Pix da semana", name: "Pix da semana", icon: "wallet", lado: "dinheiro", aviso: "dinheiro", um: "pessoa", muitos: "pessoas" },
  { id: "antecipacoes", faz: "Pagar antecipação", name: "Antecipações", icon: "clock", lado: "dinheiro", aviso: "dinheiro", um: "pedido", muitos: "pedidos" },
  { id: "pixComFalha", faz: "Reenviar Pix que falhou", name: "Pix que falhou", icon: "turn", lado: "dinheiro", aviso: "dinheiro", um: "Pix", muitos: "Pix" },
  { id: "pixParados", faz: "Ver Pix parado", name: "Pix parado", icon: "block", lado: "dinheiro", aviso: "dinheiro", um: "Pix", muitos: "Pix" },
  { id: "pixComAlerta", faz: "Conferir chave Pix", name: "Chave Pix trocada há pouco", icon: "shield", lado: "dinheiro", aviso: "dinheiro", um: "Pix para conferir", muitos: "Pix para conferir", dentro: true },
  { id: "recargas", entra: true, faz: "Conferir recarga", name: "Recargas para conferir", icon: "plus", lado: "dinheiro", aviso: "dinheiro", um: "aviso de pagamento", muitos: "avisos de pagamento" },
  { id: "faturasVencidas", entra: true, faz: "Cobrar fatura vencida", name: "Faturas vencidas", icon: "doc", lado: "dinheiro", aviso: "dinheiro", um: "fatura", muitos: "faturas" },

  { id: "alertas", faz: "Decidir conta em verificação", name: "Contas em verificação", icon: "shield", lado: "gente", aviso: "cadastros", antes: true },
  { id: "lgpd", faz: "Responder pedido de dados", name: "Pedidos sobre dados pessoais", icon: "lock", lado: "gente", aviso: "atendimento", antes: true },
  { id: "seguro", faz: "Responder relato de acidente", name: "Relatos de acidente", icon: "heart", lado: "gente", aviso: "atendimento", antes: true },
  { id: "cadastros", faz: "Analisar cadastro", name: "Cadastros novos", icon: "user", lado: "gente", aviso: "cadastros" },
  { id: "revisoes", faz: "Rever cadastro", name: "Cadastros que pediram revisão", icon: "turn", lado: "gente", aviso: "cadastros" },
  { id: "documentos", faz: "Conferir documento", name: "Documentos", icon: "doc", lado: "gente", aviso: "cadastros" },
  { id: "carteiras", faz: "Conferir carteira de trabalho", name: "Carteiras de trabalho", icon: "doc", lado: "gente", aviso: "cadastros" },
  { id: "vinculos", faz: "Definir ligação com a empresa", name: "Gestores sem ligação com a empresa", icon: "team", lado: "gente", aviso: "cadastros" },
  { id: "horas", faz: "Decidir horas em desacordo", name: "Horas em desacordo", icon: "clock", lado: "gente", aviso: "operacao" },
  { id: "negadas", faz: "Decidir entrada negada", name: "Entradas negadas", icon: "block", lado: "gente", aviso: "operacao" },
  { id: "suspensoes", faz: "Analisar justificativa de falta", name: "Justificativas de falta", icon: "calendar", lado: "gente", aviso: "operacao" },
  { id: "turmas", faz: "Marcar presença da turma", name: "Turmas para marcar presença", icon: "check", lado: "gente", aviso: "operacao" },
  { id: "contestacoes", faz: "Responder valor contestado", name: "Valores contestados", icon: "wallet", lado: "gente", aviso: "atendimento" },
  { id: "retidos", faz: "Decidir valor retido", name: "Valores retidos", icon: "lock", lado: "gente", aviso: "atendimento" },
  { id: "avaliacoes", faz: "Decidir nota contestada", name: "Notas contestadas", icon: "info", lado: "gente", aviso: "atendimento" },
  { id: "suporte", faz: "Responder suporte", name: "Pedidos de suporte", icon: "chat", lado: "gente", aviso: "atendimento" },
  { id: "contas", faz: "Responder pedido da conta", name: "Pedidos sobre a conta", icon: "user", lado: "gente", aviso: "atendimento" },
  { id: "encerramentos", faz: "Tratar encerramento", name: "Empresas que querem encerrar", icon: "exit", lado: "gente", aviso: "atendimento" },
  { id: "comunidade", faz: "Ler publicação", name: "Publicações da Comunidade", icon: "team", lado: "gente", aviso: "atendimento" },
  { id: "camisetas", faz: "Enviar camiseta", name: "Camisetas para enviar", icon: "shirt", lado: "gente", aviso: "operacao" },
  { id: "dicas", faz: "Revisar dica", name: "Dicas para revisar", icon: "chat", lado: "gente", aviso: "atendimento" },
];
const rows = (filas) => QUEUES.map((q) => ({ ...q, ...filas[q.id] })).filter((q) => q.quantos > 0);
/** Primeiro o que passou do prazo; depois o que não pode esperar; depois o mais antigo. */
const order = (a, b) => !!b.atrasado - !!a.atrasado || !!b.antes - !!a.antes || (a.desde || "").localeCompare(b.desde || "");
export const people = (filas) => rows(filas).filter((q) => q.lado === "gente").sort(order);
/** Dinheiro que entra das empresas: nunca se mistura com o Pix das pessoas. */
export const incoming = (filas) => rows(filas).filter((q) => q.entra);
export const money = (filas) => rows(filas).filter((q) => q.lado === "dinheiro" && !q.entra).sort((a, b) => !!b.atrasado - !!a.atrasado);
/** Quantos itens esperam o admin, sem contar duas vezes o que está em duas filas. */
export const waiting = (filas) => rows(filas).reduce((n, q) => n + (q.dentro ? 0 : q.quantos), 0);
export const queuesOf = (filas) => rows(filas).filter((q) => !q.dentro);
/** O dinheiro que precisa sair: a soma das linhas do cartão. A chave trocada já está nelas. */
export const toPay = (filas) => rows(filas).filter((q) => !q.entra && !q.dentro && q.lado === "dinheiro").reduce((n, q) => n + Math.round(q.total * 100), 0) / 100;

const MIN = 60000, DAY = 24 * 60 * MIN;
const plural = (n, um, muitos) => `${n.toLocaleString("pt-BR")}\u00a0${n === 1 ? um : muitos}`;
/** "há 20 minutos", "há 3 horas", "há 1 dia". */
export function ago(iso, now = Date.now()) {
  const ms = Math.max(0, now - Date.parse(iso));
  if (ms < MIN) return "agora";
  if (ms < 60 * MIN) return `há ${plural(Math.floor(ms / MIN), "minuto", "minutos")}`;
  if (ms < DAY) return `há ${plural(Math.floor(ms / (60 * MIN)), "hora", "horas")}`;
  return `há ${plural(Math.floor(ms / DAY), "dia", "dias")}`;
}
const sameDay = (a, b) => a.toDateString() === b.toDateString();
const hour = (d) => `${d.getHours()}h${d.getMinutes() ? String(d.getMinutes()).padStart(2, "0") : ""}`;
/** "até hoje, 22h" ou "venceu ontem, 22h". A hora nunca cai sozinha na outra linha. */
export function until(iso, now = new Date()) {
  const d = new Date(iso), at = (n) => { const x = new Date(now); x.setDate(x.getDate() + n); return x; };
  if (Number.isNaN(+d)) return "até o fim do prazo";
  const day = sameDay(d, now) ? "hoje" : sameDay(d, at(1)) ? "amanhã" : sameDay(d, at(-1)) ? "ontem" : d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
  return d < now ? `venceu ${/\d/.test(day) ? `em ${day}` : day},\u00a0${hour(d)}` : `até ${day},\u00a0${hour(d)}`;
}
/** Nas listas: { text, late }. O prazo quando a equipe ligou um; senão, há quanto tempo espera. */
export const waitOf = (x, now = new Date()) => (x.responderAte ? { text: until(x.responderAte, now).replace(/^./, (c) => c.toUpperCase()), late: new Date(x.responderAte) < now } : { text: `Espera ${ago(x.desde, +now)}`, late: false });
/** A frase ao lado da soma: a mais antiga da lista, ou quantas passaram do prazo. */
export function oldest(list) {
  const late = list.filter((x) => waitOf(x).late).length, first = list.reduce((a, x) => (!a || (x.desde || "") < a ? x.desde || "" : a), "");
  return late ? plural(late, "passou do prazo", "passaram do prazo") : first ? `Quem espera há mais tempo está na fila ${ago(first)}` : "";
}
export const waitText = (q) => q.ate ? `${q.quantos > 1 ? "O primeiro " : ""}${until(q.ate)}`.replace(/^./, (c) => c.toUpperCase()) : (q.quantos === 1 ? `Esperando ${ago(q.desde)}` : `A mais antiga, ${ago(q.desde)}`);
export const moneyText = (q) => [plural(q.quantos, q.um, q.muitos), q.ate ? `${q.quantos > 1 ? "o primeiro " : ""}${until(q.ate)}` : ago(q.desde)].join(", ");

/** Os Pix das pessoas que esperam alguém, cada um uma vez: a contagem do item Pix no menu. */
export const pixWaiting = (filas) => money(filas).filter((q) => !q.dentro).reduce((n, q) => n + q.quantos, 0);

/** O sino: uma linha por fila, só das que a pessoa quer acompanhar. Dinheiro com prazo passado aparece sempre. */
export const adminNotices = (filas, settings) => rows(filas).filter((q) => (q.atrasado && q.lado === "dinheiro") || (settings.canalApp && settings[q.aviso]))
  .sort(order).map((q) => ({ id: `${q.id}:${q.desde}`, title: q.name, text: q.lado === "dinheiro" ? `${moneyText(q)}.` : q.quantos === 1 ? `${waitText(q)}.` : `${q.quantos.toLocaleString("pt-BR")} esperando. ${waitText(q)}.` }));
/** A unidade por extenso. A loja pode já ter escrito "Unidade 3" no nome. */
export const unitText = (nome = "") => (/^(unidade|filial|loja)\b/i.test(nome.trim()) ? nome.trim() : `Unidade ${nome.trim()}`);
/** ["Autônomo", cidade] em uma linha. O que falta não deixa vírgula solta. */
export const inLine = (...parts) => parts.filter((x) => String(x ?? "").trim()).join(", ");
/** Texto que alguém escreveu, com um ponto só no fim. */
export const dot = (t) => { const s = String(t ?? "").trim(); return !s || /[.!?…]$/.test(s) ? s : `${s}.`; };
