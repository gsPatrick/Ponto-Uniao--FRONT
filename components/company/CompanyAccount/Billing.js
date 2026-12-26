"use client";
/** Cobrança: o mês, de onde vem o gasto, as últimas faturas, como pagar (fatura ou saldo) e as regras. */
import Link from "next/link";
import Counter from "@/components/atoms/Counter/Counter";
import Icon from "@/components/atoms/Icon/Icon";
import Items from "@/components/app/Settings/Items";
import { Limit } from "@/components/company/CompanyHome/Cards";
import Balances from "@/components/company/CompanyWallet/Balances";
import NoMoney from "@/components/company/NoMoney/NoMoney";
import PayMode from "@/components/company/PayMode/PayMode";
import Paged from "@/components/molecules/Paged/Paged";
import { Bars, Card } from "@/components/worker/WorkerEarnings/parts";
import Problem from "@/components/app/Problem/Problem";
import useExport from "@/hooks/useExport";
import { LIVE } from "@/lib/api";
import { actor, can, costSheet, limitOf, monthCost, seenBills, unitsOf } from "@/lib/company";
import { count, monthKey, monthName } from "@/lib/missions";
import { balances, deadline, fit, hoursText, readBill, unitName } from "@/lib/bills";
import { brl } from "@/lib/themes";
import { BILLING as ON } from "@/lib/rules";
import { askText } from "@/components/company/NoAccess/NoAccess";
import { billingFields, readOnly } from "./fields";
import styles from "./Billing.module.css";

const FEW = 6;
export default function Billing({ data, list: every, settings, onEdit }) {
  const { day, company } = data;
  const out = useExport();
  if (!can(settings, "dinheiro")) return <NoMoney settings={settings} />;
  // Quem cuida de uma unidade vê o gasto dela.
  const own = unitsOf(settings), all = !actor(settings).unidade;
  const list = own.length === settings.unidades.length ? every : every.filter((m) => own.some((u) => u.id === m.unitId));
  const bills = seenBills(company.invoices, settings).map((f) => readBill(f, day));
  const whole = monthCost(list, day);
  const places = own.map((u) => {
    const c = monthCost(list.filter((m) => m.unitId === u.id), day);
    return { id: u.id, name: u.nome, text: c.booked ? `Mais ${brl(c.booked)} reservados` : "Nada reservado", value: c.done };
  }).sort((a, b) => b.value - a.value);
  const run = (id, item) => (id === "editar" ? onEdit(item) : out.save("ponto-uniao-gastos.csv", () => `\ufeff${costSheet(list)}`));
  return (
    <>
      <div className={styles.top}>
        <Card title={monthName(monthKey(day))}>
          <div>
            <p className={styles.big} style={fit(whole.done)}><Counter value={whole.done} /></p>
            <p className={styles.soft}>{whole.booked ? <>Já trabalhado. Mais <Counter value={whole.booked} /> em missões reservadas.</> : whole.done ? "Já trabalhado. Nada reservado." : "Nenhuma missão neste mês ainda."}</p>
          </div>
          {limitOf(settings) ? <Limit limit={limitOf(settings)} {...whole} /> : all && <p className={styles.soft}>Sem limite por mês. Você pode definir um abaixo.</p>}
        </Card>
        <Card title="Por unidade">{!places.length ? <p className={styles.soft}>Com uma unidade cadastrada, você vê aqui o gasto de cada endereço. <Link href="/empresa/conta?aba=unidades">Cadastrar unidade</Link></p> : <Paged items={places} size={FEW} label="Páginas de unidades">{(part, page) => <Bars key={page} rows={part} max={places[0]?.value} />}</Paged>}</Card>
        {!ON ? <Card title="Saldo" action={<Link href="/empresa/faturas">Ver saldo</Link>}><Balances rows={balances(company, own, false)} /></Card> : <Card title="Últimas faturas" action={bills.length > 0 && <Link href="/empresa/faturas">Ver todas</Link>}>
          {!bills.length && <p className={styles.soft}>{company.invoices.length ? "As faturas são da empresa inteira. Quem cuida de uma unidade só não vê." : "A primeira fatura aparece aqui no fim do mês em que houver uma missão."}</p>}
          <ul className={styles.bills}>
            {bills.slice(0, FEW).map((f) => (
              <li key={f.id}><Link href={`/empresa/faturas?fatura=${f.id}`}>
                <span><strong>{f.name}{f.unidade && `, ${unitName(settings.unidades)(f.unidade)}`}</strong>{count(f.missions)}, {hoursText(f.hours)}</span>
                <span className={styles.end}><b>{brl(f.total)}</b><em className={f.state === "paga" ? "" : styles.due}>{deadline(f)}</em></span><Icon name="next" size={18} />
              </Link></li>
            ))}
          </ul>
        </Card>}
      </div>
      {ON && all && <PayMode company={company} settings={settings} />}
      <Problem problem={out.problem} onRetry={() => run("gastos")} />
      <Items groups={all ? billingFields(ON, true) : readOnly(billingFields(ON, false), settings)} run={run} note={`${LIVE ? "" : "Demonstração: valores de exemplo, e nada é cobrado ou enviado."}${all ? " O limite avisa, mas não impede de publicar." : ` Estas escolhas valem para a empresa inteira. Quer mudar algo? ${askText(settings, "dinheiro", "")}`}`} />
    </>
  );
}
