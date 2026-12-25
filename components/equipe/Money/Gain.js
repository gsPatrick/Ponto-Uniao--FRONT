"use client";
/** O que fica com o Ponto União. Já ganho é só hora confirmada e antecipação paga; o que está reservado aparece separado. */
import { useState } from "react";
import Avatar from "@/components/atoms/Avatar/Avatar";
import Blank from "@/components/app/Blank/Blank";
import { Block } from "@/components/app/Page/Page";
import { has } from "@/components/molecules/Search/Search";
import PayChart from "@/components/organisms/PayChart/PayChart";
import Table from "@/components/equipe/Table/Table";
import { Card, Deck, Facts, Filters, Money, Stack } from "@/components/equipe/Kit/Kit";
import { cents, sum } from "@/lib/equipe/say";
import { count, monthKey, monthName, parse } from "@/lib/missions";
import { brl } from "@/lib/themes";
import styles from "./Gain.module.css";

const SPANS = [["0", "Este mês"], ["1", "Mês passado"], ["3", "Últimos 3 meses"], ["6", "Últimos 6 meses"], ["12", "Últimos 12 meses"]];
const short = (k) => parse(`${k}-01`).toLocaleDateString("pt-BR", { month: "short" }).replace(".", "");
export default function Gain({ v }) {
  const [span, setSpan] = useState("0");
  const [query, setQuery] = useState("");
  const [at, setAt] = useState(11);
  const month = (back) => monthKey(v.dia, back), all = Array.from({ length: 12 }, (_, i) => month(11 - i));
  const months = span === "1" ? [month(1)] : all.slice(-Math.max(1, Number(span)));
  const inside = (x) => months.includes(x.mes);
  const jobs = v.ganhos.filter(inside), early = v.adiantados.filter(inside);
  const fee = sum(jobs, "taxa"), extra = sum(early, "taxa");
  const bars = all.map((mes) => ({ date: mes, label: short(mes), total: cents(sum(v.ganhos.filter((x) => x.mes === mes), "taxa") + sum(v.adiantados.filter((x) => x.mes === mes), "taxa")) }));
  const byShop = new Map();
  jobs.forEach((x) => { const s = byShop.get(x.empresa) || { id: x.empresa, quantas: 0, base: 0, taxa: 0 }; byShop.set(x.empresa, { ...s, quantas: s.quantas + x.quantas, base: cents(s.base + x.base), taxa: cents(s.taxa + x.taxa) }); });
  const list = [...byShop.values()].filter((s) => has(v.empresa(s.id).nome, query)).sort((a, b) => b.taxa - a.taxa);
  const c = v.caixa;
  return (
    <>
      <div className={styles.top}>
        <Card dark title="Já é do Ponto União"><Money value={cents(fee + extra)} /><Stack parts={[{ name: "Taxa das missões", value: fee, tone: "a" }, { name: "Taxa das antecipações", value: extra, tone: "b" }]} /></Card>
        <section className={styles.months}><h2>{monthName(bars[at].date)}: {brl(bars[at].total)}</h2><PayChart weeks={bars} at={at} onAt={setAt} span={12} label="Ganho por mês" /></section>
      </div>
      <Deck>
        <Card title="Na sua conta, mas não é seu"><Money value={c.total} /><Facts items={[["Saldo das empresas", brl(c.saldo)], ["Reservado em missões", brl(c.reservado)], ["Das pessoas", brl(c.pessoas)]]} /></Card>
        <Card title="Pode entrar"><Money value={v.previsto.taxa} /><p>A taxa de {count(v.previsto.missoes)} que ainda {v.previsto.missoes === 1 ? "falta" : "faltam"} acontecer ou conferir. Só vira ganho quando a loja confirma as horas.</p></Card>
        <Card title="Lojas devendo"><Money value={c.devendo} /><p>{c.devendo ? "Lojas com saldo abaixo de zero. Cobre antes de elas publicarem de novo." : "Nenhuma loja com saldo abaixo de zero."}</p></Card>
      </Deck>
      <Block title="Por empresa">
        <Filters search="Buscar empresa" query={query} onQuery={setQuery} picks={[{ label: "Período", options: SPANS, value: span, onChange: setSpan }]} />
        <Table label="Ganho por empresa" items={list} head={["Empresa", "Pessoas pagas", "Valor das pessoas", "Taxa"]} reset={query + span} row={(s) => { const e = v.empresa(s.id); return { lead: <Avatar name={e.nome} />, title: e.nome, text: e.cidade, cells: [`${count(s.quantas, "lugar", "lugares")} em missões`, brl(s.base)], value: brl(s.taxa) }; }}
          empty={query ? <Blank soft title="Nada com esse nome" text="Confira a escrita ou mude o período." /> : <Blank title="Ainda sem ganho neste período" text="A taxa entra quando a loja confirma as horas de uma missão." />} />
      </Block>
    </>
  );
}
