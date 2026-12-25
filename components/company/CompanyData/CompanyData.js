"use client";
/** Documentos e dados da empresa: monta as listas; o desenho é do DataCenter. */
import DataCenter from "@/components/app/DataCenter/DataCenter";
import useDemo from "@/hooks/useDemo";
import useSettings from "@/hooks/useSettings";
import { can, costSheet, monthCost, ownMissions, seenBills, unitsOf } from "@/lib/company";
import download from "@/lib/download";
import { LEGAL_VERSION } from "@/lib/legal/meta";
import privacidade from "@/lib/legal/privacidade";
import termos from "@/lib/legal/termos";
import { dayShort, monthKey, monthName, parse, role } from "@/lib/missions";
import { billPaper, deadline, readBill, shownBills, unitName } from "@/lib/bills";
import { costRows, costSum } from "@/lib/costs";
import { FEE_NAME } from "@/lib/fee";
import { acceptance, paper } from "@/lib/papers";
import { brl } from "@/lib/themes";
import { earned } from "@/lib/worker";
import { useRules } from "@/services/rules";

const SENT = [
  { id: "cartao-cnpj", state: "ok", name: "Cartão do CNPJ", text: "Emitido no site da Receita Federal.", details: [["Situação", "Ativa"], ["Enviado em", "02/09/2026"], ["Aprovado em", "03/09/2026"]] },
  { id: "contrato-social", state: "ok", name: "Contrato social", text: "A última versão registrada.", details: [["Tipo", "Contrato social"], ["Enviado em", "02/09/2026"], ["Aprovado em", "04/09/2026"]] },
  { id: "responsavel", state: "ok", icon: "user", name: "Documento do responsável", text: "RG ou CNH de quem assina pela empresa.", details: [["Tipo", "Documento de identidade"], ["Enviado em", "02/09/2026"], ["Aprovado em", "03/09/2026"]] },
  { id: "procuracao", state: "falta", name: "Procuração", text: "Só se quem usa a conta não for sócio da empresa." },
];
/** Conta aberta pelo cadastro: as datas são as dela, não as do exemplo. */
function sentBy({ desde, procuracao }) {
  if (!desde) return SENT;
  const on = parse(desde).toLocaleDateString("pt-BR");
  const dates = [["Enviado em", on], ["Aprovado em", on]];
  // O cartão do CNPJ não é pedido no cadastro: a consulta na Receita vale por ele.
  return SENT.filter((d) => d.id !== "cartao-cnpj").map((d) => (d.details ? { ...d, details: [d.details[0], ...dates] } : { ...d, ...(procuracao && { state: "ok", details: [["Tipo", d.name], ...dates] }) }));
}
const LEGAL = [[termos, "/termos"], [privacidade, "/privacidade"]];
/** billing: a empresa recebe fatura. A equipe pode trocar com o aplicativo aberto. */
const sharesOf = (billing) => ({
  yes: ["Quem trabalha vê", ["Nome e logo da empresa", "Nota e apresentação", "Endereço e chegada da unidade", "Missões publicadas"]],
  no: ["Quem trabalha não vê", ["CNPJ e documentos", "Telefone e e-mail da conta", billing ? "Gastos, limite e faturas" : "Gastos, limite e saldo", "Lista de gestores", "Favoritos e bloqueados"]],
});
const CARE = { title: "Os dados de quem trabalha aí", list: ["Use nome e foto só para receber a pessoa e cuidar da missão.", "Não copie, não poste e não passe esses dados para outras empresas.", "Se algum dado vazar, avise o Ponto União no mesmo dia."] };

export default function CompanyData() {
  const data = useDemo();
  const [s] = useSettings();
  const { BILLING } = useRules().values;
  // Quem cuida de uma unidade vê o gasto e as missões dela.
  const own = unitsOf(s);
  const list = ownMissions(data.missions, s.unidades).filter((m) => own.length === s.unidades.length || own.some((u) => u.id === m.unitId));
  const { done } = monthCost(list, data.day);
  const now = monthKey(data.day);
  const month = monthName(now);
  const worked = list.filter((m) => !m.canceled && monthKey(m.date) === now).flatMap((m) => m.people.filter((p) => ["finalizada", "analise"].includes(p.status)).map((p) => [`${p.name}, ${role(m.role).name}, ${dayShort(m.date)}`, brl(earned(m, p))]));
  const sum = costSum(costRows(list.filter((m) => monthKey(m.date) === now)));
  // Cada papel vê só os documentos da parte que cuida.
  const [owns, money] = [can(s, "conta"), can(s, "dinheiro")];
  const groups = [
    owns && { title: "Enviados pela empresa", items: sentBy(s) },
    money && { title: BILLING ? "Faturas e gastos" : "Saldo e gastos", link: BILLING ? ["/empresa/faturas", "Ver faturas"] : ["/empresa/faturas?aba=gastos", "Ver gastos"], items: [
      { id: "gastos", icon: "wallet", name: `Gastos de ${month.split(" ")[0].toLowerCase()}`, text: `${brl(done)} até agora`, status: "Atualizado hoje", details: [["Mês", month], ["Pessoas", brl(sum.pay)], [FEE_NAME, brl(sum.fee)], ["Total", brl(done)]],
        make: () => paper({ title: "Gastos do mês", fields: [["Empresa", s.nome], ["Mês", month], ["Total", brl(done)]], rows: [...worked, ["Pessoas", brl(sum.pay)], [FEE_NAME, brl(sum.fee)], ["Total", brl(done)]] }),
        extra: [{ name: "Baixar planilha", onClick: () => download("ponto-uniao-gastos.csv", `\ufeff${costSheet(list)}`, "text/csv;charset=utf-8") }] },
      ...seenBills(shownBills(data.company.invoices, data.day), s).map((f) => {
        const b = readBill(f, data.day);
        const where = b.unidade ? unitName(s.unidades)(b.unidade) : "";
        return { id: `fatura-${f.id}`, name: `Fatura de ${b.name.toLowerCase()}${where && `, ${where}`}`, text: `${brl(b.total)}. ${deadline(b)}`, status: deadline(b),
          details: [["Mês", b.name], ...(where ? [["Unidade", where]] : []), ["Missões", String(b.missions)], ["Total", brl(b.total)], ...(b.notaFiscal ? [["Nota fiscal", b.notaFiscal]] : [])],
          make: () => billPaper(f, data.day, s) };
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
