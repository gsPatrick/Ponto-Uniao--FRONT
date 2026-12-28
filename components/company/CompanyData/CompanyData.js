"use client";
/** Documentos e dados da empresa: monta as listas; o desenho é do DataCenter. */
import DataCenter from "@/components/app/DataCenter/DataCenter";
import useDemo from "@/hooks/useDemo";
import useSettings from "@/hooks/useSettings";
import useFeeName from "@/hooks/useFeeName";
import { can, costSheet, monthCost, ownMissions, seenBills, unitsOf } from "@/lib/company";
import download from "@/lib/download";
import { LEGAL_VERSION } from "@/lib/legal/meta";
import privacidade from "@/lib/legal/privacidade";
import termos from "@/lib/legal/termos";
import { monthKey, monthName, parse, role, shortDate } from "@/lib/missions";
import { billPaper, deadline, readBill, shownBills, unitName } from "@/lib/bills";
import { costRows, costSum } from "@/lib/costs";
import { acceptance, fullDate, paper } from "@/lib/papers";
import { brl } from "@/lib/themes";
import { earned } from "@/lib/worker";
import { configAt, useConfig } from "@/services/config";
import { useRules } from "@/services/rules";

/** [EX] A conta de exemplo: o dia em que cada documento foi aprovado. O cartão do CNPJ não é mais pedido, e o enviado continua na lista. */
const EXAMPLE = { on: "2026-09-02", ok: { "contrato-social": "04/09/2026", responsavel: "03/09/2026" } };
const CNPJ = { id: "cartao-cnpj", state: "ok", name: "Cartão do CNPJ", text: "Emitido no site da Receita Federal.", details: [["Situação", "Ativa"], ["Enviado em", "02/09/2026"], ["Aprovado em", "03/09/2026"]] };
/**
 * Os pedidos agora, mais os que a empresa já mandou e a equipe deixou de pedir. O enviado fica com o nome do dia.
 * list: os documentos de agora, também os desligados.
 */
function sentBy({ desde, procuracao, enviados, documentos }, list) {
  const on = desde || EXAMPLE.on, day = parse(on).toLocaleDateString("pt-BR"), then = configAt(on).documentos.empresa;
  const first = enviados || ["contrato-social", "responsavel", ...(desde && procuracao ? ["procuracao"] : [])];
  const items = list.filter((d) => d.ligado || first.includes(d.id) || documentos[d.id]).map((d) => {
    const known = { id: d.id, icon: d.icon, name: d.name, text: d.text, state: "falta" };
    if (!first.includes(d.id)) return known;
    const { name, tipo } = then.find((x) => x.id === d.id) || d;
    return { ...known, name, state: "ok", details: [["Tipo", tipo], ["Enviado em", day], ["Aprovado em", desde ? day : EXAMPLE.ok[d.id]]] };
  });
  return desde ? items : [CNPJ, ...items];
}
const LEGAL = [[termos, "/termos"], [privacidade, "/privacidade"]];
/** billing: a empresa recebe fatura. A equipe pode trocar com o aplicativo aberto. */
const sharesOf = (billing) => ({
  yes: ["Quem trabalha vê", ["Nome e logo da empresa", "Nota e apresentação", "Endereço e chegada da unidade", "Missões publicadas"]],
  no: ["Quem trabalha não vê", ["CNPJ e documentos", "Telefone e e-mail da conta", billing ? "Gastos, limite e faturas" : "Gastos, limite e saldo", "Lista de gestores"]],
});
const CARE = { title: "Os dados de quem trabalha aí", list: ["Use nome e foto só para receber a pessoa e cuidar da missão.", "Não copie, não poste e não passe esses dados para outras empresas.", "Se algum dado vazar, avise o Ponto União no mesmo dia."] };

export default function CompanyData() {
  const feeName = useFeeName();
  const config = useConfig();
  const data = useDemo();
  const [s] = useSettings();
  const { BILLING } = useRules().values;
  // Quem cuida de uma unidade vê o gasto e as missões dela.
  const own = unitsOf(s);
  const list = ownMissions(data.missions, s.unidades).filter((m) => own.length === s.unidades.length || own.some((u) => u.id === m.unitId));
  const { done } = monthCost(list, data.day);
  const now = monthKey(data.day);
  const month = monthName(now);
  const worked = list.filter((m) => !m.canceled && monthKey(m.date) === now).sort((a, b) => a.date.localeCompare(b.date)).flatMap((m) => m.people.filter((p) => ["finalizada", "analise"].includes(p.status)).map((p) => [p.name, brl(earned(m, p)), { date: shortDate(m.date), sub: `${role(m.role).name}, ${unitName(s.unidades)(m.unitId)}` }]));
  const sum = costSum(costRows(list.filter((m) => monthKey(m.date) === now)));
  // Cada papel vê só os documentos da parte que cuida.
  const [owns, money] = [can(s, "conta"), can(s, "dinheiro")];
  const groups = [
    owns && { title: "Enviados pela empresa", items: sentBy(s, config.documentos.empresa) },
    money && { title: BILLING ? "Faturas e gastos" : "Saldo e gastos", link: BILLING ? ["/empresa/faturas", "Ver faturas"] : ["/empresa/faturas?aba=gastos", "Ver gastos"], items: [
      { id: "gastos", file: `gastos-${now}`, icon: "wallet", name: `Gastos de ${month.split(" ")[0].toLowerCase()}`, text: `${brl(done)} até agora`, status: "Atualizado hoje", details: [["Mês", month], ["Pessoas", brl(sum.pay)], [feeName, brl(sum.fee)], ["Total", brl(done)]],
        pdf: `/empresa/gastos.pdf?mes=${now}`,
        make: () => paper({ kind: "gastos", hero: [`Total de ${month.toLowerCase()}`, brl(done)], fields: [["Empresa", s.razao || s.nome], ["CNPJ", s.cnpj], ["Mês", month], ["Emitido em", fullDate(data.day)]],
          rows: [{ title: "Quem trabalhou", ...(!worked.length && { text: "Ninguém trabalhou neste mês." }) }, ...worked], sums: [["Pessoas", brl(sum.pay)], [feeName, brl(sum.fee)]], total: ["Total", brl(done)] }),
        extra: [{ name: "Baixar planilha", onClick: () => download("ponto-uniao-gastos.csv", `\ufeff${costSheet(list)}`, "text/csv;charset=utf-8") }] },
      ...seenBills(shownBills(data.company.invoices, data.day), s).map((f) => {
        const b = readBill(f, data.day);
        const where = b.unidade ? unitName(s.unidades)(b.unidade) : "";
        return { id: `fatura-${f.id}`, file: `fatura-${b.key}`, name: `Fatura de ${b.name.toLowerCase()}${where && `, ${where}`}`, text: `${brl(b.total)}. ${deadline(b)}`, status: deadline(b),
          details: [["Mês", b.name], ...(where ? [["Unidade", where]] : []), ["Missões", String(b.missions)], ["Total", brl(b.total)], ...(b.notaFiscal ? [["Nota fiscal", b.notaFiscal]] : [])],
          pdf: `/empresa/faturas/${f.id}.pdf`, make: () => billPaper(f, data.day, s) };
      }),
    ] },
    { title: "Termos aceitos", items: LEGAL.map(([doc, href]) => ({ id: `aceite-${href.slice(1)}`, icon: "check", name: doc.title, text: `Versão ${LEGAL_VERSION}, aceita no cadastro`, status: "Aceito no cadastro", details: [["Versão", LEGAL_VERSION], ["Conta", s.nome]], make: () => acceptance(doc, s.nome), extra: [{ name: "Ler o texto completo", href }] })) },
  ].filter(Boolean);
  const fields = [
    { title: "Empresa", href: "/empresa/conta", items: [
      { name: "Nome", value: s.nome, why: "Aparece em todas as missões." },
      { name: "Razão social", value: s.razao, why: BILLING ? "Vai na fatura." : "Identifica a empresa nos documentos." },
      { name: "CNPJ", value: s.cnpj, secret: true, why: "Confirma que a empresa existe e está ativa." },
    ] },
    { title: "Contato", href: "/empresa/conta", items: [
      { name: "Telefone", value: s.telefone, secret: true, why: "Suporte sobre uma missão." },
      { name: "E-mail da conta", value: s.email, secret: true, why: "Entrar na conta e receber avisos." },
      { name: BILLING ? "E-mail da fatura" : "E-mail do financeiro", value: s.emailFatura, secret: true, why: BILLING ? "Receber a cobrança." : "Receber avisos de saldo e recarga." },
    ] },
    { title: "Unidades", empty: "Nenhuma unidade cadastrada.", href: "/empresa/conta?aba=unidades", items: s.unidades.map((u) => ({ name: u.nome, value: u.endereco, why: "Mostrado a quem reserva a missão." })) },
    { title: "Pessoas com acesso", empty: "Nenhum gestor cadastrado.", href: "/empresa/conta?aba=gestores", items: s.gestores.map((g) => ({ name: g.nome, value: g.email, secret: true, why: g.convite ? "Convite pendente." : "Entra na conta da empresa." })) },
  ].map((g) => (owns ? g : { ...g, href: "" }));
  return <DataCenter name={s.nome} groups={groups} fields={fields} shares={sharesOf(BILLING)} extra={CARE} settingsHref="/empresa/configuracoes" backup={() => ({ missoes: list })} />;
}
