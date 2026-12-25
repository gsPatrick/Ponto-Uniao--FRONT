/** Palavras, datas e contas do painel. Nada aqui conhece a tela. */
import { dayOf } from "@/lib/bills";
import { withFee } from "@/lib/fee";
import { addDays, clock, dayName, dayShort, hoursUntil, parse, shortDate, time } from "@/lib/missions";

export const cents = (n) => Math.round(n * 100) / 100;
export const sum = (list, k) => cents(list.reduce((t, x) => t + (typeof k === "function" ? k(x) : x[k]), 0));
/** Ontem, hoje e amanhã por extenso; o resto curto, como "Ter, 22/12". */
export const day = (d) => (dayName(d).includes(" de ") ? dayShort(d) : dayName(d));
/** Aceita "2026-12-25T14:30" e a hora com fuso que a API manda. */
export function when(em) {
  if (!em) return "";
  if (!em.includes("T")) return day(em);
  const far = /Z$|[+-]\d\d:\d\d$/.test(em), d = far && new Date(em);
  return `${day(far ? dayOf(em) : em.slice(0, 10))}, ${far ? clock(d.getHours() + d.getMinutes() / 60) : em.slice(11, 16)}`;
}
/** Dias em que os bancos abrem. Os feriados fixos nacionais; os que mudam de data ficam com a API. */
const FIXED = ["01-01", "04-21", "05-01", "09-07", "10-12", "11-02", "11-15", "11-20", "12-25"];
export function nextWorkday(day) { let d = day; do d = addDays(d, 1); while ([0, 6].includes(parse(d).getDay()) || FIXED.includes(d.slice(5))); return d; }
export const CLOSE_AT = 22;
/** Até quando o Pix antecipado precisa sair: o prazo gravado no pedido ou, no exemplo, o próximo dia útil. */
export function deadline(pix, now) {
  const until = pix.ate || `${nextWorkday(pix.pedidoEm.slice(0, 10))}T${CLOSE_AT}:00`, late = until < now;
  return { until, late, text: late ? `Atrasado desde ${shortDate(until.slice(0, 10))}` : `Até ${day(until.slice(0, 10)).toLowerCase()}, ${Number(until.slice(11, 13))}h` };
}
export function maskKey(pix) {
  if (!pix) return "Sem chave";
  const { tipo, chave } = pix;
  if (tipo === "email") { const [a, b] = chave.split("@"); return `${a.slice(0, 2)}•••@${b}`; }
  return tipo === "aleatoria" ? `${chave.slice(0, 4)}••••${chave.slice(-4)}` : `••••${chave.slice(-4)}`;
}
export const KEY_TYPE = { cpf: "CPF", email: "E-mail", celular: "Celular", aleatoria: "Chave aleatória" };
export const PHASE = { aguardando: ["soft", "Ainda não pagou"], conferencia: ["wait", "Para conferir"], confirmada: ["ok", "Confirmada"], diferente: ["ok", "Outro valor"], recusada: ["bad", "Recusada"], vencida: ["soft", "Venceu"], cancelada: ["soft", "Cancelada"] };
export const PIX = { enviando: ["wait", "Falta pagar"], pago: ["ok", "Feito"], falhou: ["bad", "Devolvido"] };
export const SIGNUP = { analise: ["wait", "Para analisar"], corrigir: ["soft", "Esperando correção"], aprovado: ["ok", "Aprovado"], recusado: ["bad", "Recusado"] };
export const ACCOUNT = { ativa: ["ok", "Ativa"], bloqueada: ["bad", "Bloqueada"], desativada: ["bad", "Desativada"] };
/** De onde veio o bloqueio da empresa. Sem valor, foi a equipe. */
export const blockedBy = (c) => (c.situacao !== "bloqueada" ? "" : c.origem === "divida" ? "Por fatura vencida" : "Pela equipe");
export const ASKS = { suporte: "Suporte", lgpd: "Dados pessoais", documento: "Documento", carteira: "Carteira de trabalho", valor: "Valor contestado" };
export const ASK_STATE = { enviado: ["wait", "Para responder"], atendimento: ["wait", "Em atendimento"], respondido: ["soft", "Respondido"], encerrado: ["ok", "Encerrado"] };
export const PERSON = { reservada: "Reservou", confirmada: "Confirmou", presente: "Trabalhando", finalizada: "Terminou", analise: "Em análise", falta: "Faltou", barrada: "Não entrou" };
/** "R$ 1.250,50" ou "1250,5" viram 1250.5. Vazio ou errado: null. */
export function toMoney(text) {
  const t = String(text).replace(/[R$\s]/g, "");
  if (!/^\d{1,3}(\.\d{3})*(,\d{1,2})?$|^\d+([.,]\d{1,2})?$/.test(t)) return null;
  const br = t.includes(",") || /^\d{1,3}(\.\d{3})+$/.test(t);
  return cents(Number(br ? t.replace(/\./g, "").replace(",", ".") : t));
}
export const asMoney = (n) => n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
/** De uma missão: o que custou, quanto ainda está reservado do saldo da empresa e quanto já virou ganho. */
export function missionMoney(m) {
  const each = cents(m.rate * m.hours), of = (p) => p.valor ?? each;
  const open = m.fechada || m.cancelada ? 0 : Math.max(0, m.seats - m.pessoas.length);
  const waiting = m.cancelada ? [] : m.pessoas.filter((p) => !p.ok && !["falta", "barrada"].includes(p.status));
  const done = m.pessoas.filter((p) => p.ok && p.status === "finalizada");
  const held = cents(open * withFee(each, m.taxa) + sum(waiting, (p) => withFee(of(p), m.taxa)));
  return { each, cost: cents(m.seats * withFee(each, m.taxa)), held, heldFee: cents(held - open * each - sum(waiting, of)), paid: sum(done, of), fee: sum(done, (p) => withFee(of(p), m.taxa) - of(p)) };
}
export function missionState(m) {
  if (m.cancelada) return ["bad", "Cancelada"];
  const left = m.seats - m.pessoas.length, until = hoursUntil(m);
  if (until + m.hours < 0) return m.pessoas.some((p) => !p.ok && ["finalizada", "analise"].includes(p.status)) ? ["wait", "Falta conferir"] : ["ok", "Terminou"];
  if (until <= 0) return ["wait", "Acontecendo"];
  return left > 0 ? ["soft", `Falta${left === 1 ? "" : "m"} ${left}`] : ["ok", "Completa"];
}
export const missionWhen = (m) => `${day(m.date)}, ${time(m)}`;
export const span = (a, b) => `${clock(a)} às ${clock(b)}`;
/** "25 de dezembro de 2026", como a data dos termos. */
export const dateText = () => new Date().toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" });
/** "há 3 horas", "há 2 dias". */
export function sinceText(em, now) {
  const h = Math.max(0, (new Date(now) - new Date(em.length > 10 ? em : `${em}T08:00`)) / 36e5);
  if (h < 1) return "Há menos de 1 hora";
  return h < 48 ? `Há ${Math.floor(h)} ${Math.floor(h) === 1 ? "hora" : "horas"}` : `Há ${Math.floor(h / 24)} dias`;
}
/** As missões que a pessoa ainda vai fazer, ou em que já está (dentro), da mais próxima à mais distante. */
export const bookingsOf = (list, id) => list.filter((m) => !m.cancelada && hoursUntil(m) + m.hours > 0)
  .flatMap((m) => m.pessoas.filter((p) => p.id === id && ["reservada", "confirmada", "presente"].includes(p.status)).map((p) => ({ ...m, status: p.status, dentro: p.status === "presente" || hoursUntil(m) <= 0, cru: p.cru })))
  .sort((a, b) => hoursUntil(a) - hoursUntil(b));
