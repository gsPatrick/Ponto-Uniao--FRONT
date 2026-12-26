"use client";
/** Análise: de onde vem o dinheiro. Conta só o que já foi recebido. */
import { useState } from "react";
import Link from "next/link";
import RoleArt from "@/components/atoms/RoleArt/RoleArt";
import Button from "@/components/atoms/Button/Button";
import Blank from "@/components/app/Blank/Blank";
import Segmented from "@/components/molecules/Segmented/Segmented";
import { count, monthKey, monthName, parse, role, spanText } from "@/lib/missions";
import { brl, fit } from "@/lib/themes";
import { jobsIn, payDay, total } from "@/lib/worker";
import { workOf } from "./hours";
import { Bars, Card, Money, PERIODS } from "./parts";
import styles from "./Insights.module.css";

const WEEK = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const FULL = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
const group = (list, of) => [...new Set(list.map(of))].map((id) => ({ id, list: list.filter((i) => of(i) === id) })).map((g) => ({ ...g, value: total(g.list) })).sort((a, b) => b.value - a.value);

/** O que cada cartão vai mostrar, enquanto não há dados. */
const GHOSTS = [["Por função", "Qual trabalho paga melhor a sua hora.", [92, 64, 40]], ["Por dia da semana", "Em que dias vale mais a pena sair de casa.", [58, 84, 70]], ["Por loja", "Onde você mais trabalha e quanto recebe lá.", [76, 48, 30]]];

export default function Insights({ data, money, hidden }) {
  const [period, setPeriod] = useState("mes");
  const of = (back) => money.sent.filter((p) => monthKey(payDay(p)) === monthKey(data.day, back));
  const pixes = period === "tudo" ? money.sent : of(period === "mes" ? 0 : 1);
  const works = pixes.flatMap((p) => p.items);
  const sum = total(works);
  const hoursIn = (list) => list.reduce((t, i) => t + workOf(i, data.missions).hours, 0);
  const hours = hoursIn(works);
  const before = period === "mes" ? total(of(1).flatMap((p) => p.items)) : 0;
  const diff = sum - before;
  const roles = group(works, (i) => i.role);
  const places = group(works, (i) => i.place);
  const days = WEEK.map((_, d) => total(works.filter((i) => parse(i.date).getDay() === d)));
  const best = days.indexOf(Math.max(...days));

  return (
    <div className={styles.screen}>
      <div className={styles.period}><Segmented label="Período" options={PERIODS} value={period} onChange={setPeriod} /></div>
      {!works.length ? (
        <>
          <Blank title={money.sent.length ? "Nenhum Pix neste período." : "Descubra o que rende mais para você."} text={money.sent.length ? "Os seus outros repasses continuam em Tudo." : "Depois do primeiro Pix, esta tela mostra quanto você ganha por hora, por função e por loja."}>
            {money.sent.length ? <Button onClick={() => setPeriod("tudo")}>Ver tudo</Button> : !money.off && <Button as={Link} href="/autonomo/missoes">Ver missões</Button>}
          </Blank>
          <div className={styles.cards}>
            {GHOSTS.map(([title, text, sizes]) => <Card key={title} title={title}><p>{text}</p><span className={styles.ghost} aria-hidden="true">{sizes.map((w, n) => <i key={n} style={{ width: `${w}%`, "--n": n }} />)}</span></Card>)}
          </div>
        </>
      ) : (
        <>
          <section className={styles.hero}>
            <div className={styles.lead}>
              <h2>Você ganhou</h2>
              <p style={fit(sum)}><Money value={sum} /></p>
              {before > 0 && !hidden && <span>{diff === 0 ? "O mesmo que" : `${brl(Math.abs(diff))} a ${diff > 0 ? "mais" : "menos"} que`} em {monthName(monthKey(data.day, 1)).split(" ")[0].toLowerCase()}</span>}
            </div>
            <dl>
              <div><dt>Por hora</dt><dd><Money value={hours ? sum / hours : 0} /></dd></div>
              <div><dt>Por missão</dt><dd><Money value={sum / jobsIn(works)} /></dd></div>
              <div><dt>Missões</dt><dd>{jobsIn(works).toLocaleString("pt-BR")}</dd></div>
              <div><dt>Horas</dt><dd>{Math.round(hours).toLocaleString("pt-BR")}</dd></div>
            </dl>
          </section>
          <div key={period} className={styles.cards}>
            <Card title="Por função">
              <Bars rows={roles.map((r) => ({ id: r.id, name: role(r.id).name, text: `${count(jobsIn(r.list))}${hidden ? "" : `, ${brl(r.value / (hoursIn(r.list) || 1))} por hora`}`, value: r.value, art: <RoleArt role={r.id} /> }))} />
            </Card>
            <Card title="Por dia da semana">
              <div className={styles.days} style={{ "--at": best }}>
                {days.map((v, d) => (
                  <div key={d} className={d === best ? styles.best : ""}>
                    <span className={styles.track}><i style={{ height: `${Math.max(4, (v / days[best]) * 100)}%`, "--n": d }} /></span>
                    <span aria-hidden="true">{WEEK[d]}</span><span className="sr-only">{FULL[d]}: {hidden ? "valor oculto" : brl(v)}</span>
                  </div>
                ))}
              </div>
              <p>{FULL[best]} foi o dia que mais rendeu: <Money value={days[best]} />.</p>
            </Card>
            <Card title="Por loja">
              <Bars rows={places.map((p) => ({ id: p.id, name: p.id, text: `${count(jobsIn(p.list))}, ${spanText(Math.round(hoursIn(p.list)))}`, value: p.value }))} />
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
