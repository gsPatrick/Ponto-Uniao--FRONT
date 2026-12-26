"use client";
/** Estornos: no saldo, o que voltou; na fatura, o que deixou de ser cobrado. Cada valor com o motivo. */
import { useState } from "react";
import Link from "next/link";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Counter from "@/components/atoms/Counter/Counter";
import Icon from "@/components/atoms/Icon/Icon";
import Select from "@/components/atoms/Select/Select";
import { Empty } from "@/components/app/Page/Page";
import Paged from "@/components/molecules/Paged/Paged";
import Segmented from "@/components/molecules/Segmented/Segmented";
import { Bars, Card, List, part } from "@/components/worker/WorkerEarnings/parts";
import look from "@/components/worker/WorkerEarnings/Extract.module.css";
import Problem from "@/components/app/Problem/Problem";
import useExport from "@/hooks/useExport";
import { byReason, fit, joined, notCharged, partsText, refunded, refundSheet, stamp, unitName } from "@/lib/bills";
import { ALL, plural, prepaid, unitsOf } from "@/lib/company";
import { BILLING } from "@/lib/rules";
import { hasFee } from "@/lib/fee";
import { brl } from "@/lib/themes";
import { useRules } from "@/services/rules";
import Faq from "./Faq";
import styles from "./CompanyBills.module.css";

const PAGE = 8;
const WHERE = [{ id: "saldo", name: "Pagas com saldo" }, { id: "fatura", name: "Pagas por fatura" }];
const SAYS = {
  saldo: ["Voltou para o saldo", "O valor voltou para a unidade que publicou a missão."],
  fatura: ["Deixou de ser cobrado", "Estes valores não entram na fatura. Você não precisa pedir nada de volta."],
};
/** fee: há taxa hoje ou em alguma missão da lista. */
const faqOf = (fee) => [
  ["O lugar ficou vazio", "Ninguém reservou até a missão terminar. O valor desse lugar não é cobrado."],
  ["A pessoa faltou", "Depois que a loja registra a falta, o valor dela não é cobrado."],
  ["A pessoa saiu antes", "Conta só o tempo trabalhado. A diferença não é cobrada."],
  ["Cancelei ou tirei lugares", "O valor da missão cancelada ou dos lugares retirados não é cobrado."],
  ...(fee ? [["E a taxa?", "Volta junto com o valor de cada pessoa."]] : []),
];

export default function Refunds({ list, company, settings }) {
  const units = settings.unidades;
  const own = unitsOf(settings);
  const mine = (r) => own.length === units.length || own.some((u) => u.id === r.unit);
  const all = { saldo: refunded(company.moves).filter(mine), fatura: BILLING ? notCharged(list).filter(mine) : [] };
  const [source, setSource] = useState(prepaid(settings) ? "saldo" : "fatura");
  const [unit, setUnit] = useState(ALL);
  const [why, setWhy] = useState(ALL);
  const both = all.saldo.length > 0 && all.fatura.length > 0;
  const rows = all[source];
  const name = unitName(units);
  const here = rows.filter((r) => unit === ALL || r.unit === unit);
  const reasons = byReason(here);
  const shown = here.filter((r) => why === ALL || r.reason === why);
  const total = here.reduce((t, r) => t + r.value, 0);
  const places = [...new Set(rows.map((r) => r.unit))].map((id) => [id, name(id)]).sort((a, b) => a[1].localeCompare(b[1]));
  const clear = () => { setUnit(ALL); setWhy(ALL); };
  const { values } = useRules();
  const out = useExport();
  const save = () => out.save("ponto-uniao-estornos.csv", () => refundSheet(shown, units));
  return (
    <>
      {both && <div className={styles.where}><Segmented label="Quais missões" options={WHERE} value={source} onChange={(id) => { setSource(id); clear(); }} /></div>}
      <div className={`${styles.top} ${styles.fresh}`}>
        <section className={styles.hero}>
          <div>
            <h2>{SAYS[source][0]}</h2>
            <p className={`${styles.owed} ${styles.number}`} style={fit(total)}><Counter value={total} /></p>
            <p>{rows.length ? SAYS[source][1] : "Falta, lugar vazio, missão cancelada e hora não trabalhada aparecem aqui."}</p>
          </div>
          <BrandMark state={rows.length ? "join" : "empty"} />
          {source === "fatura" && <p className={styles.small}>Conta feita com as suas missões que não usaram saldo.</p>}
        </section>
        <Card title="Por motivo">{reasons.length ? <Bars rows={reasons} max={reasons[0].value} /> : <p className={styles.soft}>Nenhum valor até agora.</p>}</Card>
      </div>
      <div className={look.screen}>
        <section className={look.main}>
          <div className={styles.bar}><h2>{shown.length ? plural(shown.length, "registro", "registros") : "Registros"}</h2>{shown.length > 0 && <button type="button" onClick={save}><Icon name="download" />Planilha</button>}</div>
          <Problem problem={out.problem} onRetry={save} />
          {rows.length > 0 && <div className={styles.selects}>
            {places.length > 1 && <Select label="Unidade" options={[[ALL, "Todas as unidades"], ...places]} value={unit} onChange={(v) => { setUnit(v); setWhy(ALL); }} />}
            {reasons.length > 1 && <Select label="Motivo" options={[[ALL, "Todos os motivos"], ...reasons.map((r) => [r.id, r.name])]} value={why} onChange={setWhy} />}
          </div>}
          {shown.length ? (
            <Paged items={shown} size={PAGE} label="Páginas de estornos" reset={`${source}${unit}${why}`}>{(slice, page) => (
              <List key={page} className={styles.moves}>{slice.map((r) => (
                <li key={r.id}><div>
                  <span className={part.art}><Icon name="turn" size={24} /></span>
                  <span className={part.name}><strong>{r.reason}</strong><span>{joined([r.detail, name(r.unit), stamp(r.at)])}</span>{r.fee && <span>{partsText(r)}</span>}</span>
                  <b>{brl(r.value)}</b>
                </div></li>
              ))}</List>
            )}</Paged>
          ) : <Empty action={<Link className={styles.go} href="/empresa/missoes">Ver missões</Link>}>{source === "saldo" ? "Nada voltou para o saldo até agora." : "Nada deixou de ser cobrado até agora."}</Empty>}
        </section>
        <aside className={look.side}><Faq title="Quando não é cobrado" items={faqOf(hasFee(values) || rows.some((r) => r.fee || r.charged))} /></aside>
      </div>
    </>
  );
}
