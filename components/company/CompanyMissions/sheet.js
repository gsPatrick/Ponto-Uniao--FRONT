/** Planilha de Encerradas: uma linha por pessoa que trabalhou, com o que o check-in e o check-out registraram. */
import { hourAt, counted, needsOf, perksOf } from "@/components/company/CompanyTeam/state";
import { priced } from "@/lib/company";
import { cell, heads, number } from "@/lib/csv";
import { feeName } from "@/lib/fee";
import { role, time } from "@/lib/missions";
import { earned } from "@/lib/worker";

/** Valor já pronto para a planilha: não passa por cell. */
const NUMBERS = new Set(["Horas contadas", "Valor por hora", "Valor", "taxa", "Total"]);
const WORKED = ["finalizada", "analise"];
const COLUMNS = [
  ["Data", (m) => m.date], ["Unidade", (m) => m.unit], ["Endereço", (m) => m.address || ""], ["Função", (m) => role(m.role).name], ["Pessoa", (m, p) => p.name],
  ["Horário combinado", (m) => time(m)], ["Entrada", (m, p) => (p.in == null ? "" : hourAt(p.in))], ["Saída", (m, p) => (p.out == null ? "" : hourAt(p.out))],
  ["Horas contadas", (m, p) => number(counted(m, p))], ["Valor por hora", (m) => number(m.rate)], ["Adicional", (m) => `${m.bonus || 0}%`], ["Valor", (m, p) => number(earned(m, p))],
  ["Horas confirmadas", (m, p) => (p.hoursOk ? "Sim" : "Não")], ["Liberado pela loja", (m, p) => (p.byStore ? "Sim" : "Não")],
  ["Requisitos", (m) => needsOf(m).join(", ")], ["Benefícios", (m) => perksOf(m).join(", ")], ["Publicada por", (m) => m.by || ""], ["Publicada em", (m) => (m.at || "").replace("T", " ")],
  ["taxa", (m, p) => number(priced(m, earned(m, p)) - earned(m, p))], ["Total", (m, p) => number(priced(m, earned(m, p)))],
];
export default function missionSheet(list) {
  const rows = list.filter((m) => !m.canceled).flatMap((m) => m.people.filter((p) => WORKED.includes(p.status)).map((p) => COLUMNS.map(([name, get]) => (NUMBERS.has(name) ? get(m, p) : cell(get(m, p)))).join(";")));
  return [heads(COLUMNS.map(([name]) => (name === "taxa" ? feeName() : name))), ...rows].join("\r\n");
}
