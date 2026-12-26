"use client";
/** Gastos: o que a pessoa gasta para trabalhar, quanto quer guardar e quanto sobra. */
import { useState } from "react";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import Chips from "@/components/molecules/Chips/Chips";
import Paged from "@/components/molecules/Paged/Paged";
import Segmented from "@/components/molecules/Segmented/Segmented";
import { count, dayShort, monthKey } from "@/lib/missions";
import { fit } from "@/lib/themes";
import { payDay } from "@/lib/worker";
import { useConfig } from "@/services/config";
import { saveSetting } from "@/services/settings";
import { Bars, Card, List, Money, PERIODS, part } from "./parts";
import styles from "./Costs.module.css";

/** Exemplos para os tipos que já vêm prontos. O criado no painel aparece só com o nome. */
const HINT = { Transporte: "Ônibus, gasolina, corrida", Alimentação: "Lanche e almoço", Uniforme: "Calça, sapato, camiseta", Celular: "Internet e recarga" };
const QUICK = 4;

const PAGE = 8;
export default function Costs({ data, settings, money, onSheet }) {
  const { opcoes } = useConfig();
  const [period, setPeriod] = useState("mes");
  const inside = (day) => period === "tudo" || monthKey(day) === monthKey(data.day, period === "mes" ? 0 : 1);
  const got = money.sent.filter((p) => inside(payDay(p))).reduce((t, p) => t + p.total, 0);
  const list = settings.gastos.filter((g) => inside(g.data)).sort((a, b) => b.data.localeCompare(a.data) || b.id.localeCompare(a.id));
  const spent = list.reduce((t, g) => t + g.valor, 0);
  const keep = Math.max(0, got - spent) * (Number(settings.reserva) / 100);
  const left = got - spent - keep;
  const part1 = (v) => `${got > 0 ? Math.min(100, Math.max(0, (v / Math.max(got, spent)) * 100)) : 0}%`;
  const kinds = [...new Set(list.map((g) => g.tipo))].map((id) => { const of = list.filter((g) => g.tipo === id); return { id, name: id, text: count(of.length, "gasto", "gastos"), value: of.reduce((t, g) => t + g.valor, 0) }; }).sort((a, b) => b.value - a.value);

  return (
    <div className={styles.screen}>
      <div className={styles.period}><Segmented label="Período" options={PERIODS} value={period} onChange={setPeriod} /></div>
      <section className={styles.hero}>
        <div className={styles.lead}>
          <h2>{left < 0 ? "Faltou" : "Sobrou"}</h2>
          <p style={fit(Math.abs(left))}><Money value={Math.abs(left)} /></p>
          {!money.off && <Button onClick={() => onSheet({ id: "gasto" })}>Anotar gasto</Button>}
        </div>
        <div>
          <span className={styles.bar} aria-hidden="true"><i style={{ width: part1(spent) }} /><i style={{ width: part1(keep) }} /><i style={{ width: part1(left) }} /></span>
          <dl>
            <div><dt>Recebido</dt><dd><Money value={got} /></dd></div>
            <div><dt><i aria-hidden="true" />Gastos</dt><dd><Money value={spent} /></dd></div>
            <div><dt><i aria-hidden="true" />Guardado</dt><dd><Money value={keep} /></dd></div>
          </dl>
        </div>
      </section>
      <div className={styles.cols}>
        <Card title="Seus gastos">
          {list.length ? (
            <Paged items={list} size={PAGE} label="Páginas de gastos" reset={period}>{(slice, page) => <List key={page}>
              {slice.map((g) => {
                const what = <><span className={part.name}><strong>{g.nota || g.tipo}</strong><span>{g.nota && `${g.tipo}, `}{dayShort(g.data)}</span></span><b><Money value={g.valor} /></b></>;
                return <li key={g.id}>{money.off ? <div>{what}</div> : <button type="button" aria-label={`Editar ${g.nota || g.tipo}`} onClick={() => onSheet({ id: "gasto", gasto: g })}>{what}<Icon name="next" size={18} /></button>}</li>;
              })}
            </List>}</Paged>
          ) : money.off ? <p>Nenhum gasto anotado.</p> : (
            <>
              <p>O que você gasta para trabalhar? Toque para anotar e ver quanto sobra de verdade.</p>
              <ul className={styles.quick}>{opcoes.gastos.slice(0, QUICK).map(([kind]) => <li key={kind}><button type="button" onClick={() => onSheet({ id: "gasto", tipo: kind })}><strong>{kind}</strong>{HINT[kind]}<Icon name="plus" size={22} /></button></li>)}</ul>
            </>
          )}
        </Card>
        <div className={styles.side}>
          {kinds.length > 0 && <Card title="Para onde vai"><Bars key={period} rows={kinds} /></Card>}
          {!money.off && <Card title="Guardar uma parte">
            <p>Para impostos e imprevistos. Um contador pode dizer quanto faz sentido para você.</p>
            <Chips label="Quanto guardar" options={opcoes.reserva} value={settings.reserva} onChange={(v) => saveSetting("reserva", v)} />
            <p className={styles.note}>A conta usa o que sobra depois dos gastos. Nada sai do seu Pix: é só um lembrete.</p>
          </Card>}
        </div>
      </div>
    </div>
  );
}
