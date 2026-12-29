/** O Registro em frases: quem, o que fez, quanto e com quem. Os assuntos seguem GET /auditoria. */
import { didText } from "@/lib/admin/log";
import { addDays, dayName, iso, today } from "@/lib/missions";
import { has } from "@/lib/search";
import { brl } from "@/lib/themes";

/** [id, nome, começos do nome da ação]. Os mesmos de GET /auditoria. "conteudos." é o nome só da demonstração. */
export const GROUPS = [
  ["todos", "Tudo", []], ["dinheiro", "Dinheiro", ["pix.", "recarga.", "saldo.", "retido.", "contestacao.", "fatura.", "gateway.", "ganho.", "relatorio."]], ["pedidos", "Suporte", ["pedido.", "anexo.", "camiseta.", "dica."]],
  ["cadastros", "Cadastros", ["cadastro."]], ["documentos", "Documentos", ["documento.", "carteira.", "arquivo."]], ["contas", "Contas", ["conta.", "revisao.", "empresa.", "acesso.", "equipe.", "contato."]], ["suspeitas", "Verificação", ["alerta."]],
  ["missoes", "Missões", ["missao.", "caso.", "horas.", "negada.", "suspensao.", "falta.", "reserva.", "nota."]], ["turmas", "Cursos", ["turma.", "curso."]], ["comunidade", "Comunidade", ["comunidade."]], ["regras", "Sistema", ["regras.", "conteudo.", "conteudos.", "armazenamento."]],
];
export const inGroup = (acao, id) => id === "todos" || GROUPS.find(([g]) => g === id)?.[2].some((p) => acao.startsWith(p));
/** Onde o valor entra na frase quando não cabe no fim. */
const WITH = { "pix.feito": (v) => `Marcou como feito o Pix de ${v}`, "pix.reenviar": (v) => `Mandou de novo o Pix de ${v}`, "saldo.adicionar": (v) => `Pôs ${v} de saldo`, "saldo.corrigir": (v) => `Corrigiu ${v} do saldo`, "empresa.devolver-saldo": (v) => `Devolveu ${v} de saldo`, "pix.ver-chave": () => didText("pix.ver-chave"), "pix.chave-conferida": () => didText("pix.chave-conferida") };
const SHIRT = { separada: "Separou uma camiseta", pronta: "Enviou uma camiseta", entregue: "Marcou uma camiseta como entregue", recusada: "Recusou um pedido de camiseta" };
/** "Confirmou a recarga de R$ 500,00" */
export function deedText({ acao, detalhe }) {
  if (acao === "camiseta.etapa" && SHIRT[detalhe?.para]) return SHIRT[detalhe.para];
  const c = Math.abs(detalhe?.centavos || 0), v = c > 0 && brl(c / 100);
  return !v ? didText(acao) : WITH[acao] ? WITH[acao](v) : `${didText(acao)} de ${v}`;
}
/** A API só manda o e-mail: quem usa este aparelho aparece com o nome; os outros, com o começo do e-mail. */
export const whoText = ({ id, email }, me) => (id === me.id ? me.nome.split(" ")[0] || "Você" : email.split("@")[0].split(/[._\d]/)[0].replace(/^./, (l) => l.toUpperCase()) || email || "Equipe");
export const sentence = (row, me) => { const d = deedText(row); return `${whoText(row.quem, me)} ${d[0].toLowerCase()}${d.slice(1)}`; };
export const whenText = (em) => { const d = new Date(em); return `${dayName(iso(d))}, ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; };
export const PERIODS = [["sempre", "Todos os dias"], ["hoje", "Hoje"], ["7", "7 dias"], ["30", "30 dias"], ["dia", "Escolher o dia"]];
const inPeriod = (em, period, day) => { const d = iso(new Date(em)); return period === "hoje" ? d === today() : period === "dia" ? !day || d === day : period === "sempre" || d > addDays(today(), -Number(period)); };
export const logList = (rows, { kind, who, period, day, query }, me) => rows.filter((r) => inGroup(r.acao, kind) && (!who || r.quem.id === who) && inPeriod(r.em, period, day) && (!query.trim() || has(`${sentence(r, me)} ${r.nome || ""} ${r.detalhe?.motivo || ""}`, query)));
export const peopleOf = (rows, me) => [...new Map(rows.map((r) => [r.quem.id, r.quem])).values()].map((q) => [q.id, whoText(q, me)]);
