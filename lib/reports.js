/**
 * Os relatórios de cada área, na ordem da tela. O mesmo que a API tem em src/features/relatorios: test/contrato/relatorios.test.js confere.
 *   art      desenho de lib/admin/arts.js
 *   filters  "unidade", "funcao", "situacao", "busca". Só os que a API aceita
 *   need     o que o gestor precisa poder fazer. bill: só existe enquanto há fatura
 *   still    é a situação de agora: não tem período
 */
const r = (id, name, text, art, filters = [], more = {}) => ({ id, name, text, art, filters, ...more });
const [F, S, B, U] = ["funcao", "situacao", "busca", "unidade"], money = { need: "dinheiro" };
export const REPORTS = {
  autonomo: [
    { topic: "Dinheiro", items: [
      r("ganhos", "Missões feitas", "Cada missão que você fez, com as horas e o valor.", "ganho", [F, S, B]),
      r("recebimentos", "Pix recebidos", "Tudo que já caiu na sua conta e o que está a caminho.", "pix", [S]),
      r("meses", "Mês a mês", "Quanto você trabalhou e recebeu em cada mês.", "dia"),
      r("gastos", "Gastos anotados", "O que você gastou para trabalhar.", "fatura", [S, B]),
    ] },
    { topic: "Trabalho", items: [
      r("presenca", "Presença", "Onde você foi, faltou ou cancelou.", "feito", [F, S, B]),
      r("avaliacoes", "Avaliações recebidas", "As notas e os comentários das lojas.", "estrela", [F, S, B]),
    ] },
  ],
  empresa: [
    { topic: "Dinheiro", items: [
      r("gastos", "Gastos com missões", "Cada pessoa que trabalhou e quanto custou.", "ganho", [U, F, S, B], money),
      r("unidades", "Custo por unidade e função", "Onde a empresa gasta mais.", "loja", [U, F], money),
      r("saldo", "Movimentos do saldo", "O que entrou e o que saiu, um por um.", "saldo", [U, S], money),
      r("estornos", "Estornos", "O que voltou para a empresa e por quê.", "recarga", [U], money),
      r("faturas", "Faturas", "Pagas, em aberto e vencidas.", "fatura", [U, S], { ...money, bill: true }),
    ] },
    { topic: "Equipe", items: [
      r("missoes", "Missões publicadas", "O que foi publicado e quantos lugares foram ocupados.", "dia", [U, F, S]),
      r("presenca", "Presença e faltas", "Quem veio e quem faltou.", "feito", [U, F, S, B]),
      r("pessoas", "Quem trabalhou", "As pessoas que já passaram pela empresa.", "pessoas", [U, F, B]),
    ] },
  ],
  admin: [
    { topic: "Dinheiro", items: [
      r("ganho", "Ganho por empresa", "Quanto ficou com você e de onde veio.", "ganho", [B]),
      r("pix", "Pix para as pessoas", "Pagos, por pagar e devolvidos.", "pix", [S, B]),
      r("recargas", "Recargas das empresas", "O que cada empresa pôs, manual ou pela Efí.", "recarga", [S, B]),
      r("saldos", "Saldo de cada unidade", "Quanto cada empresa tem agora.", "saldo", [B], { still: true }),
      r("faturas", "Faturas das empresas", "Pagas, em aberto e vencidas.", "fatura", [S, B]),
    ] },
    { topic: "Trabalho", items: [
      r("missoes", "Missões", "Tudo que foi publicado, com os lugares ocupados.", "dia", [F, S, B]),
      r("funcoes", "Procura por função", "Quais funções as empresas mais pedem.", "lista", [F]),
      r("presenca", "Presença e faltas", "Quem veio, faltou ou cancelou.", "feito", [F, S, B]),
      r("avaliacoes", "Avaliações", "As notas dos dois lados.", "estrela", [S, F, B]),
    ] },
    { topic: "Contas", items: [
      r("autonomos", "Autônomos", "Quem entrou, quanto trabalhou e a nota.", "pessoas", [S, B]),
      r("empresas", "Empresas", "Quem entrou e quantas missões publicou.", "loja", [S, B]),
      r("suporte", "Pedidos de ajuda", "O que pediram e o que falta responder.", "conversa", [S, B]),
    ] },
  ],
};
export const PERIODS = [["mes", "Este mês"], ["semana", "Últimos 7 dias"], ["passado", "Mês passado"], ["tres", "Últimos 3 meses"], ["ano", "Este ano"], ["tudo", "Desde o começo"], ["datas", "Escolher as datas"]];
export const SIZE = 20;
/** Os relatórios que esta pessoa pode abrir. can(o que precisa), bills: a conta tem fatura. */
export const reportsOf = (area, { can = () => true, bills = true } = {}) => REPORTS[area]
  .map((t) => ({ ...t, items: t.items.filter((x) => (!x.need || can(x.need)) && (!x.bill || bills)) })).filter((t) => t.items.length);
/** O pedido para a API: só o que foi escolhido e o relatório aceita. */
export function queryOf(report, f) {
  const q = new URLSearchParams();
  if (!report.still) { q.set("periodo", f.periodo); if (f.periodo === "datas") { q.set("de", f.de); q.set("ate", f.ate); } }
  for (const k of report.filters) { const v = f[k]?.trim(); if (v) q.set(k, v); }
  return q.toString();
}
/** O que falta para o período escolhido valer. */
export const datesProblem = ({ periodo, de, ate }) => (periodo !== "datas" ? "" : !de || !ate ? "Escolha as duas datas." : de > ate ? "A primeira data precisa vir antes da segunda." : "");
