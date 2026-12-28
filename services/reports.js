/** Os relatórios: ver uma parte, baixar em PDF e em planilha. Com a API, tudo vem dela; na demonstração, de reports-demo.js. */
import { api, LIVE } from "@/lib/api";
import { fullDate, paper, signature } from "@/lib/papers";
import { monthName } from "@/lib/missions";
import { queryOf, SIZE } from "@/lib/reports";
import { openFile, SHEET } from "@/services/live/arquivo";
import { reportDemo } from "@/services/reports-demo";
import { savePaper } from "@/components/organisms/DocumentViewer/save";

const PRINTED = 300; // na demonstração o PDF é desenhado no aparelho: mais que isto trava o celular
const pathOf = (area, id) => `/${area === "admin" ? "equipe" : area}/relatorios/${id}`;
export const readReport = async (area, report, f, page) => (LIVE ? api("GET", `${pathOf(area, report.id)}?${queryOf(report, f)}&limite=${SIZE}&cursor=${(page - 1) * SIZE}`, null, { area }) : reportDemo(area, report.id, f, { cursor: (page - 1) * SIZE }));
export const spanText = ({ de, ate } = {}) => (!de ? "Hoje" : de === "2000-01-01" ? "Desde o começo" : de === ate ? fullDate(de) : `${fullDate(de)} a ${fullDate(ate)}`);

/** chosen: [[filtro, o que foi escolhido]], para o alto do papel. */
export async function reportPdf(area, report, f, chosen) {
  if (LIVE) return savePaper({ id: report.id, pdf: `${pathOf(area, report.id)}.pdf?${queryOf(report, f)}` });
  const r = reportDemo(area, report.id, f, { limite: PRINTED }), [first, ...others] = r.somas, rows = [];
  let month = null;
  for (const i of r.itens) {
    const key = i.data.slice(0, 7);
    if (key !== month) { month = key; rows.push({ title: key ? monthName(key) : report.name }); }
    rows.push([i.texto, i.valor, { date: i.data && fullDate(i.data).slice(0, 5), sub: [i.apoio, i.selo?.texto].filter(Boolean).join(", ") }]);
  }
  const kind = area === "empresa" ? "gastos" : "extrato";
  return savePaper({ id: report.id, pages: paper({ kind, signed: { ...signature(kind), titulo: report.name, observacao: "" }, hero: [first.nome, first.valor], fields: [["Período", spanText(r.periodo)], ...chosen], rows: rows.length ? rows : [{ title: "Resultado", text: "Nada encontrado com estes filtros." }],
    sums: others.map((s) => [s.nome, s.valor]), total: [first.nome, first.valor], notice: r.itens.length < r.total ? `Este arquivo mostra as primeiras ${r.itens.length} linhas de ${r.total.toLocaleString("pt-BR")}. Os totais são de todas.` : "" }) });
}
const quote = (v) => `"${String(v ?? "").replaceAll('"', '""').replace(/^([=+\-@\t\r])(?!R\$|\d)/, "'$1")}"`;
/** O conteúdo da planilha, para useExport. */
export async function reportSheet(area, report, f) {
  if (LIVE) return openFile(`/api/v1${pathOf(area, report.id)}.csv?${queryOf(report, f)}`, report.id, SHEET);
  const r = reportDemo(area, report.id, f, { limite: 0 });
  return `\ufeff${[["Data", "Nome", "Detalhe", "Situação", "Valor"], ...r.itens.map((i) => [fullDate(i.data), i.texto, i.apoio, i.selo?.texto ?? "", i.valor])].map((l) => l.map(quote).join(";")).join("\r\n")}`;
}
