"use client";
/** Gastos: o que foi trabalhado em cada mês, com a parte das pessoas e a taxa separadas. */
import { useState } from "react";
import Link from "next/link";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Counter from "@/components/atoms/Counter/Counter";
import Icon from "@/components/atoms/Icon/Icon";
import RoleArt from "@/components/atoms/RoleArt/RoleArt";
import Select from "@/components/atoms/Select/Select";
import { Empty } from "@/components/app/Page/Page";
import Problem from "@/components/app/Problem/Problem";
import Paged from "@/components/molecules/Paged/Paged";
import Segmented from "@/components/molecules/Segmented/Segmented";
import { Bars, Card, List, part } from "@/components/worker/WorkerEarnings/parts";
import useExport from "@/hooks/useExport";
import useFeeName from "@/hooks/useFeeName";
import { fit, hoursText, unitName } from "@/lib/bills";
import { ALL, can, costSheet, monthCost, plural, unitsOf } from "@/lib/company";
import { costBy, costMonthsOf, costRows, costSum } from "@/lib/costs";
import { dayShort, monthKey, monthName, role } from "@/lib/missions";
import { brl } from "@/lib/themes";
import styles from "./CompanyBills.module.css";

const [PAGE, FEW] = [8, 5];
const VIEWS = [{ id: "unit", name: "Unidades" }, { id: "role", name: "Funções" }];

export default function Costs({ list: every, day, settings }) {
  const feeName = useFeeName();
  const own = unitsOf(settings);
  const list = own.length === settings.unidades.length ? every : every.filter((m) => own.some((u) => u.id === m.unitId));
  const [month, setMonth] = useState(monthKey(day));
  const [unit, setUnit] = useState(ALL);
  const [by, setBy] = useState(VIEWS[0].id);
  const out = useExport();
  const name = unitName(settings.unidades);
  const all = costRows(list);
  const rows = all.filter((r) => monthKey(r.date) === month && (unit === ALL || r.unit === unit));
  const sum = costSum(rows);
  const here = list.filter((m) => monthKey(m.date) === month && (unit === ALL || m.unitId === unit));
  const booked = month === monthKey(day) ? monthCost(here, day).booked : 0;
  const bars = costBy(rows, by, name).map((x) => ({ ...x, text: `${plural(x.n, "missão", "missões")}, ${hoursText(x.hours)}`, ...(by === "role" && { art: <RoleArt role={x.id} /> }) }));
  const save = () => out.save("ponto-uniao-gastos.csv", () => `\ufeff${costSheet(here)}`);
  const months = costMonthsOf(all, day);
  return (
    <>
      {(months.length > 1 || own.length > 1) && <div className={styles.selects}>
        {months.length > 1 && <Select label="Mês" options={months} value={month} onChange={setMonth} />}
        {own.length > 1 && <Select label="Unidade" options={[[ALL, "Todas as unidades"], ...own.map((u) => [u.id, u.nome])]} value={unit} onChange={setUnit} />}
      </div>}
      <div className={`${styles.top} ${styles.fresh}`}>
        <section className={styles.hero}>
          <div>
            <h2>Gasto de {monthName(month).split(" ")[0].toLowerCase()}</h2>
            <p className={`${styles.owed} ${styles.number}`} style={fit(sum.total)}><Counter value={sum.total} /></p>
            <p>{rows.length ? `${hoursText(sum.hours)} de trabalho.` : "Nada trabalhado ainda."}{booked > 0 && ` Mais ${brl(booked)} em missões reservadas.`}</p>
          </div>
          <BrandMark state={rows.length ? "join" : "empty"} />
          {rows.length > 0 && <dl className={styles.split}><div><dt>Pessoas</dt><dd>{brl(sum.pay)}</dd></div><div><dt>{feeName}</dt><dd>{brl(sum.fee)}</dd></div></dl>}
        </section>
        <Card title="De onde veio">{bars.length ? <><Segmented label="Ver por" options={VIEWS} value={by} onChange={setBy} /><Paged key={by} items={bars} size={FEW} label="Páginas dos valores">{(slice) => <Bars rows={slice} max={bars[0].value} />}</Paged></> : <p className={styles.soft}>Quando uma missão terminar, você vê aqui quanto custou cada unidade e cada função.</p>}</Card>
      </div>
      <section>
        <div className={styles.bar}><h2>{rows.length ? plural(rows.length, "missão", "missões") : "Missões"}</h2>{rows.length > 0 && <button type="button" onClick={save}><Icon name="download" />Planilha</button>}</div>
        <Problem problem={out.problem} onRetry={save} />
        {sum.open > 0 && <p className={styles.flag}>{sum.open === 1 ? "Uma missão ainda tem" : `${sum.open} missões ainda têm`} horas para confirmar. O valor pode mudar. {can(settings, "horas") && <Link href="/empresa/missoes?aba=conferir">Conferir horas</Link>}</p>}
        {rows.length ? (
          <Paged items={rows} size={PAGE} label="Páginas de missões" reset={`${month}${unit}`}>{(slice, page) => (
            <List key={page} className={styles.moves}>{slice.map((r) => (
              <li key={r.id}><div>
                <span className={part.art}><RoleArt role={r.role} /></span>
                <span className={part.name}><strong>{role(r.role).name}</strong><span>{dayShort(r.date)}, {name(r.unit)}. {plural(r.people, "pessoa", "pessoas")}, {hoursText(r.hours)}</span>{r.fee > 0 && <span>Pessoas {brl(r.pay)}. {feeName} {brl(r.fee)}</span>}</span>
                <b>{brl(r.total)}</b>
              </div></li>
            ))}</List>
          )}</Paged>
        ) : <Empty action={<Link className={styles.go} href="/empresa/missoes">Ver missões</Link>}>Nenhuma missão trabalhada neste período.</Empty>}
      </section>
    </>
  );
}
