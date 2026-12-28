/** O que a página de Pix filtra, ordena e escreve. Regras de tela, sem dados. */
import { dayName, iso, parse, today } from "@/lib/missions";
import { cell, heads, number } from "@/lib/csv";
import { until } from "@/lib/admin/queues";
import { has } from "@/lib/search";
import { brl } from "@/lib/themes";
import { isStuck } from "@/services/admin/pix";

export const TABS = [["fazer", "Para fazer"], ["falharam", "Falharam"], ["feitos", "Feitos"]];
export const KEY_TYPE = { cpf: "CPF", cnpj: "CNPJ", telefone: "Telefone", email: "E-mail", aleatoria: "Chave aleatória" };
export const typeName = (p) => (p.early ? "Antecipação" : "Da semana");
export const typeIcon = (p) => (p.early ? "clock" : "calendar");
const TAB_OF = { enviando: "fazer", falhou: "falharam", pago: "feitos" };
export const tabOf = (p) => TAB_OF[p.situacao];
/** Filtros da linha de etiquetas. Os dois últimos só existem em Para fazer. */
export const KINDS = [
  ["todos", "Todos", () => true], ["semana", "Da semana", (p) => !p.early && !isStuck(p)], ["antecipacao", "Antecipação", (p) => p.early && !isStuck(p)],
  ["chave", "Chave para conferir", (p) => !!p.alerta], ["parados", "Parados", isStuck],
];
export const kindsOf = (tab) => (tab === "fazer" ? KINDS : KINDS.slice(0, 3));
/** De cada fila do Início para o filtro certo daqui. */

const due = (p) => p.ate || `${p.date}T23:59:59`;
/** Para fazer: o que vence antes vem primeiro. Os outros: o mais novo primeiro. */
export function pixList(pix, { tab, kind, query }) {
  const test = (kindsOf(tab).find(([id]) => id === kind) || KINDS[0])[2];
  const list = pix.filter((p) => tabOf(p) === tab && test(p) && (!query.trim() || has(p.nome, query)));
  return list.sort(tab === "fazer" ? (a, b) => Date.parse(due(a)) - Date.parse(due(b)) || a.nome.localeCompare(b.nome, "pt-BR") : (a, b) => (b.pagoEm || b.pedidoEm).localeCompare(a.pagoEm || a.pedidoEm) || a.nome.localeCompare(b.nome, "pt-BR"));
}
export const sumPix = (list) => list.reduce((t, p) => t + Math.round(p.total * 100), 0) / 100;
const cap = (t) => t.replace(/^./, (c) => c.toUpperCase());
/** Quando: prazo do que falta, dia do que saiu ou falhou. */
export function whenText(p, now = new Date()) {
  if (p.situacao === "pago") return `Feito ${dayName(iso(new Date(p.pagoEm))).toLowerCase()}`;
  if (p.situacao === "falhou") return `Falhou ${dayName(p.date).toLowerCase()}`;
  if (p.ate) return cap(until(p.ate, now));
  const late = Math.round((parse(today()) - parse(p.date)) / 864e5);
  return late > 0 ? `Venceu há ${late} ${late === 1 ? "dia" : "dias"}` : late === 0 ? "Até hoje" : `Até ${dayName(p.date).toLowerCase()}`;
}
export const isLate = (p) => p.situacao === "enviando" && (p.atrasado || (!p.ate && p.date < today()));
const WAIT = { limite: "Passou do limite do banco", recusa: "O banco recusou", chave: "Espera a conferência da chave" };
/** O que merece atenção em um Pix: [texto, é forte?]. */
export function flagsOf(p) {
  return [
    p.situacao === "enviando" && p.alerta && ["Chave trocada há pouco", true], isStuck(p) && [WAIT[p.espera.motivo], true], p.conferirDevolucao && ["A Efí avisou que voltou: registre quanto", true], p.voltou > 0 && [`Voltaram ${brl(p.voltou)}`, true], p.motivo && [p.motivo, true],
    p.emVerificacao && ["Conta em verificação", false], p.retido > 0 && [`${brl(p.retido)} retidos`, false], p.modo === "automatico" && !isStuck(p) && ["Automático, pela Efí", false],
  ].filter(Boolean);
}
/** "1.234,56" em número. Vazio ou escrito de outro jeito: null. */
export const reais = (text) => (/^(\d+|\d{1,3}(\.\d{3})+)(,\d{1,2})?$/.test(text.trim()) ? Number(text.trim().replace(/\./g, "").replace(",", ".")) : null);
/** O erro da parte devolvida, ou vazio. O campo é a soma até agora, como na API. */
export function partError(p, text) {
  const v = reais(text), max = Math.round((p.total + p.voltou) * 100) / 100;
  if (v === null) return "Escreva um valor, como 30,50.";
  if (v > max) return `O Pix era de ${brl(max)}.`;
  if (v === p.voltou) return v ? "Este valor já está registrado." : "Escreva quanto voltou.";
  return v === max ? "Isso é o Pix inteiro. Escolha Voltou tudo." : "";
}
const HEADS = ["Pessoa", "Tipo", "Dia", "Chave Pix", "Missões", "Taxa", "Valor do Pix", "Situação", "Pago em", "Motivo", "Alerta da chave", "Chave trocada em", "Trocada por", "Chave anterior"];
const SITUATION = { enviando: "Para fazer", falhou: "Falhou", pago: "Feito" };
/** As mesmas colunas da planilha da API, com a chave escondida. */
export const pixSheet = (list) => `\ufeff${heads(HEADS)}\r\n${list.map((p) => [cell(p.nome), cell(typeName(p)), cell(p.date), cell(p.chave), cell(p.missoes), number(p.fee), number(p.total), cell(SITUATION[p.situacao]), cell(p.pagoEm ? iso(new Date(p.pagoEm)) : ""), cell(p.motivo), cell(p.alerta?.texto), cell(p.alerta ? iso(new Date(p.alerta.trocadaEm)) : ""), cell(p.alerta ? (p.alerta.quem === "equipe" ? "Equipe" : "A pessoa") : ""), cell(p.alerta?.anterior)].join(";")).join("\r\n")}`;
