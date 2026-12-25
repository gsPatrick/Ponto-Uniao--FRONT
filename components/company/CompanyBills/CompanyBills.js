"use client";
/**
 * CompanyBills: o dinheiro da empresa, conforme o jeito de pagar.
 *
 * fatura    o que vence agora, o mês que está correndo e o histórico
 * saldo     o saldo de cada unidade e tudo o que entrou e saiu
 * estornos  o que voltou, ou deixou de ser cobrado, e por quê
 * A aba fica no endereço (?aba=). Só quem cuida do dinheiro vê a tela.
 */
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import Icon from "@/components/atoms/Icon/Icon";
import { PageHead } from "@/components/app/Page/Page";
import Balances from "@/components/company/CompanyWallet/Balances";
import CompanyWallet from "@/components/company/CompanyWallet/CompanyWallet";
import NoMoney from "@/components/company/NoMoney/NoMoney";
import Segmented from "@/components/molecules/Segmented/Segmented";
import { Card } from "@/components/worker/WorkerEarnings/parts";
import useDemo from "@/hooks/useDemo";
import useSettings from "@/hooks/useSettings";
import { balances, billable, openBills } from "@/lib/bills";
import { can, ownMissions, prepaid, unitsOf } from "@/lib/company";
import Invoices from "./Invoices";
import Refunds from "./Refunds";
import styles from "./CompanyBills.module.css";

const HOME = "/empresa/faturas";

/** As abas que têm algo a dizer; a do jeito de pagar atual vem primeiro. */
function tabsOf(company, list, settings) {
  const { invoices, wallet = {}, moves = [] } = company;
  const pre = prepaid(settings);
  const bill = (!pre || invoices.length > 0 || billable(list).length > 0) && { id: "fatura", name: "Fatura" };
  const money = (pre || moves.length > 0 || Object.values(wallet).some(Boolean)) && { id: "saldo", name: "Saldo" };
  return [...(pre ? [money, bill] : [bill, money]), { id: "estornos", name: "Estornos" }].filter(Boolean);
}

export default function CompanyBills() {
  const { missions, company, day } = useDemo();
  const [settings, save] = useSettings();
  const params = useSearchParams();
  const list = ownMissions(missions, settings.unidades);
  const title = prepaid(settings) ? "Saldo e faturas" : "Faturas";

  if (!can(settings, "dinheiro")) return (
    <>
      <PageHead title={title} />
      <div className={styles.screen}>
        <NoMoney settings={settings} />
        {prepaid(settings) && <Card title="Saldo para publicar"><Balances rows={balances(company, unitsOf(settings), false)} /></Card>}
      </div>
    </>
  );

  const tabs = tabsOf(company, list, settings);
  const wanted = params.get("aba") || (params.get("fatura") ? "fatura" : "");
  const { id } = tabs.find((t) => t.id === wanted) || tabs[0];
  const go = (to) => { window.history.replaceState(null, "", `${HOME}?aba=${to}`); window.scrollTo({ top: 0 }); };
  const same = { list, company, day, settings };
  const blocked = settings.conta === "bloqueada";
  return (
    <>
      <PageHead title={title}><Link href="/empresa/conta?aba=cobranca" className={styles.rules}><Icon name="settings" size={22} />Cobrança</Link></PageHead>
      <div className={styles.tabs}><Segmented label="Partes do pagamento" options={tabs} value={id} onChange={go} /></div>
      <div key={id} className={styles.screen}>
        {id === "fatura" ? <Invoices {...same} /> : id === "saldo" ? <CompanyWallet {...same} /> : <Refunds {...same} />}
        <p className={styles.demo}>Demonstração: valores e prazos são de exemplo. Nada é cobrado.
          {(blocked || openBills(company.invoices, day).length > 0) && <button type="button" onClick={() => save("conta", blocked ? "ativa" : "bloqueada")}>{blocked ? "Liberar a conta" : "Simular conta bloqueada"}</button>}
        </p>
      </div>
    </>
  );
}
