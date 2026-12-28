"use client";
/** Ganho: o que ficou com o Ponto União, por mês e por empresa. Só a taxa: o resto do dinheiro é das empresas e das pessoas. */
import { useMemo, useState } from "react";
import { Blank, Head, List, MathRows, Row, Sum } from "@/components/admin/Kit";
import PayChart from "@/components/organisms/PayChart/PayChart";
import Segmented from "@/components/molecules/Segmented/Segmented";
import Problem from "@/components/app/Problem/Problem";
import useAdminHome from "@/hooks/useAdminHome";
import useExport from "@/hooks/useExport";
import useFilters from "@/hooks/useFilters";
import { againstText, gainSheet, joinMonths } from "@/lib/admin/money";
import { plural } from "@/lib/company";
import { monthKey, monthName, parse, today } from "@/lib/missions";
import { has } from "@/lib/search";
import { brl } from "@/lib/themes";
import { gainOf } from "@/services/admin/home";
import { adminStore } from "@/services/settings";
import styles from "./Money.module.css";

const short = (mes) => parse(`${mes}-01`).toLocaleDateString("pt-BR", { month: "short" }).replace(".", "").replace(/^./, (c) => c.toUpperCase());
export default function AdminGain() {
  const home = useAdminHome(), f = useFilters({ tabs: ["mes", "ano"] }), sheet = useExport(), months = useMemo(() => (home ? gainOf(adminStore.get().volume) : []), [home]);
  const [picked, setPicked] = useState(null), at = picked === null || picked >= months.length ? months.length - 1 : picked, year = f.tab === "ano", now = months[at];
  const shown = useMemo(() => (now ? joinMonths(year ? months.filter((m) => m.mes.slice(0, 4) === monthKey(today()).slice(0, 4)) : [now]) : null), [months, now, year]);
  if (!shown) return null;
  const shops = shown.empresas, list = shops && f.query.trim() ? shops.filter((e) => has(e.nome, f.query)) : shops, name = year ? monthKey(today()).slice(0, 4) : monthName(now.mes).toLowerCase(), versus = !year && at > 0 && now.mes !== monthKey(today()) ? againstText(now.total, months[at - 1].total) : "";
  return (
    <>
      <Head title="Ganho" text="Só o que é do Ponto União: a taxa das missões e a das antecipações." />
      <div className={styles.period}><Segmented label="Período" options={[{ id: "mes", name: "Por mês" }, { id: "ano", name: "Este ano" }]} value={f.tab} onChange={(t) => f.go(t)} /></div>
      <Sum label={`Seu ganho em ${name}`} value={shown.total} action={shops?.length ? { name: "Baixar planilha", status: sheet.status, onClick: () => sheet.save(`ganho-${year ? name : now.mes}.csv`, () => gainSheet(shops)) } : undefined}>{shown.total > 0 ? <><b>{plural(shown.quantas, "missão confirmada", "missões confirmadas")}</b>{shops && ` em ${plural(shops.length, "empresa", "empresas")}`}{versus && <>. {versus}</>}</> : "Nenhuma missão confirmada neste período"}</Sum>
      <Problem problem={sheet.problem} />
      {shown.total > 0 ? <>
        <div data-guia="ganho" className={styles.pair}>
          <section className={styles.box} aria-label="Mês a mês"><h2>Mês a mês</h2>{months.length > 1 ? <PayChart weeks={months.map((m) => ({ date: m.mes, label: short(m.mes), total: m.total, empty: !m.total }))} at={at} onAt={(i) => { setPicked(i); if (year) f.go("mes"); }} span={6} label="Ganho por mês" none="sem ganho" /> : <p className={styles.soft}>Este é o primeiro mês. Os próximos aparecem aqui, lado a lado.</p>}</section>
          <section className={styles.box} aria-label="De onde vem"><h2>De onde vem</h2>
            <MathRows rows={[["Taxa das missões", shown.missoes], [`Taxa das antecipações, ${plural(shown.pedidos, "pedido", "pedidos")}`, shown.antecipacoes], ["Seu ganho", shown.total]]} />
            {!year && now.previsto?.missoes > 0 && <p className={styles.soft}>Ainda podem entrar {brl(now.previsto.taxa)}, de {plural(now.previsto.missoes, "missão reservada", "missões reservadas")}. Não estão na soma.</p>}
          </section>
        </div>
        {list && <List label="Ganho por empresa" search="Buscar empresa" items={list} filters={{ ...f, key: `${f.key}|${at}` }} row={(e) => <Row key={e.id} name={e.nome} text={plural(e.missoes, "missão", "missões")} when={`${brl(e.base)} em missões`} value={e.taxa} />} />}
      </> : <Blank>Quando uma loja confirmar as horas da primeira missão, a sua taxa aparece aqui.</Blank>}
    </>
  );
}
