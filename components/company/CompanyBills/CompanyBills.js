"use client";
/**
 * CompanyBills: o dinheiro da empresa, conforme o jeito de pagar.
 *
 * fatura    o que vence agora, o mês que está correndo e o histórico
 * saldo     o saldo de cada unidade e tudo o que entrou e saiu
 * fatura    com a fatura desligada, só enquanto houver uma antiga vencida
 * gastos    com a fatura desligada: o que foi trabalhado em cada mês, com a taxa separada
 * estornos  o que voltou, ou deixou de ser cobrado, e por quê
 * A aba fica no endereço (?aba=). Só quem cuida do dinheiro vê a tela.
 */
import { useEffect, useRef } from "react";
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
import { LIVE } from "@/lib/api";
import { balances, billable, openBills, shownBills } from "@/lib/bills";
import { FREE, blockedAs } from "@/lib/blocked";
import { actor, can, ownMissions, prepaid, unitsOf } from "@/lib/company";
import Costs from "./Costs";
import Invoices from "./Invoices";
import Refunds from "./Refunds";
import { BILLING } from "@/lib/rules";
import { demoLate } from "@/services/billing";
import styles from "./CompanyBills.module.css";

const HOME = "/empresa/faturas";

/** As abas que têm algo a dizer; a do jeito de pagar atual vem primeiro. */
function tabsOf(company, invoices, list, settings) {
  const { wallet = {}, moves = [], recargas = [] } = company;
  const pre = prepaid(settings);
  const bill = (BILLING ? !pre || invoices.length > 0 || billable(list).length > 0 : invoices.length > 0) && { id: "fatura", name: "Fatura" };
  const money = (pre || moves.length > 0 || recargas.length > 0 || Object.values(wallet).some(Boolean)) && { id: "saldo", name: "Saldo" };
  return [...(pre ? [money, bill] : [bill, money]), !BILLING && { id: "gastos", name: "Gastos" }, { id: "estornos", name: "Estornos" }].filter(Boolean);
}

export default function CompanyBills() {
  const { missions, company, day } = useDemo();
  const [settings, save, store] = useSettings();
  const kept = useRef(new Set());
  const params = useSearchParams();
  const list = ownMissions(missions, settings.unidades);
  // Paga aqui, a dívida antiga continua na tela até a pessoa sair: ela ainda vai ver o comprovante.
  shownBills(company.invoices, day).forEach((f) => kept.current.add(f.id));
  const bills = company.invoices.filter((f) => kept.current.has(f.id));
  const title = !BILLING && !bills.length ? "Saldo" : prepaid(settings) ? "Saldo e faturas" : "Faturas";
  useEffect(() => { document.title = `${title} | Ponto União`; }, [title]); // a aba do navegador segue o modo, como o menu

  if (!can(settings, "dinheiro")) return (
    <>
      <PageHead title={title} />
      <div className={styles.screen}>
        <NoMoney settings={settings} />
        {prepaid(settings) && <Card title="Saldo para publicar"><Balances rows={balances(company, unitsOf(settings), false)} /></Card>}
      </div>
    </>
  );

  const tabs = tabsOf(company, bills, list, settings);
  const wanted = params.get("aba") || (params.get("fatura") ? "fatura" : "");
  const { id } = tabs.find((t) => t.id === wanted) || tabs[0];
  const go = (to) => { window.history.replaceState(null, "", `${HOME}?aba=${to}`); window.scrollTo({ top: 0 }); };
  const same = { list, company: { ...company, invoices: bills }, day, settings };
  const blocked = settings.conta === "bloqueada";
  const off = settings.conta === "desativada"; // lê e paga; o resto está parado
  return (
    <>
      <PageHead title={title}>{!off && <Link href="/empresa/conta?aba=cobranca" className={styles.rules}><Icon name="settings" size={22} />{BILLING ? "Cobrança" : actor(settings).unidade ? "Horas e gasto" : "Limite e horas"}</Link>}</PageHead>
      <div className={styles.tabs}><Segmented label="Partes do pagamento" options={tabs} value={id} onChange={go} /></div>
      <div key={id} className={styles.screen}>
        {id === "fatura" ? <Invoices {...same} /> : id === "saldo" ? <CompanyWallet {...same} /> : id === "gastos" ? <Costs {...same} /> : <Refunds {...same} />}
        {!LIVE && <p className={styles.demo}>Demonstração: valores e prazos são de exemplo. Nada é cobrado.
          {BILLING && !off && (blocked || openBills(company.invoices, day).length > 0) && <button type="button" onClick={() => { if (!blocked) demoLate(true); store.save(blocked ? FREE : blockedAs("divida")); }}>{blocked ? "Liberar a conta" : "Simular conta bloqueada"}</button>}
        </p>}
      </div>
    </>
  );
}
