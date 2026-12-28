"use client";
/** Resumo: próximo Pix, o caminho do dinheiro e a semana até a meta. */
import { useState } from "react";
import Link from "next/link";
import Button from "@/components/atoms/Button/Button";
import RoleArt from "@/components/atoms/RoleArt/RoleArt";
import { Empty } from "@/components/app/Page/Page";
import Paged from "@/components/molecules/Paged/Paged";
import FirstSteps from "@/components/app/FirstSteps/FirstSteps";
import PayChart from "@/components/organisms/PayChart/PayChart";
import { count, dayShort, parse, role, shortDate } from "@/lib/missions";
import { fit } from "@/lib/themes";
import { isSending, jobsIn, total, weekPlan } from "@/lib/worker";
import Openings from "@/components/worker/Openings/Openings";
import PixAlert from "./Alerts";
import { HoldCard } from "./Holds";
import { Bars, Card, List, Money, PixRow, mask, part } from "./parts";
import { slackText } from "./hours";
import styles from "./WorkerEarnings.module.css";

const DAY = 864e5;
const LAST = 4;
const TOP = 3;

const PAGE = 6;
export default function Overview({ data, settings, money, hidden, onSheet, onTab }) {
  const { confirmed, checking, booked, pixes, sent, weeks, ready, waiting, advanced, next, off, canAdvance } = money;
  const [picked, setAt] = useState(null), at = Math.min(picked ?? Infinity, weeks.length - 1); // a lista pode encolher com a tela aberta
  const [stage, setStage] = useState("pronto");
  const week = weeks[at];
  const left = Math.round((parse(next.date) - parse(data.day)) / DAY);
  const way = pixes.filter(isSending); // esperam o envio: fora de Recebido, mas à vista
  const STAGES = [
    { id: "reservado", name: "Reservado", text: count(booked.length), value: money.reserved, list: booked, empty: "Nenhuma missão reservada.", link: !off && ["/autonomo/missoes", "Ver missões abertas"] },
    { id: "loja", name: "A confirmar", text: "A loja confere", value: waiting, list: checking, empty: "Nada para conferir. Depois do check-out, a missão aparece aqui até a loja confirmar as horas." },
    { id: "pronto", name: "Disponível", text: `Pix ${next.later.length ? "a partir de" : "em"} ${shortDate(next.date)}`, value: ready, list: confirmed, empty: "Nada disponível ainda. O valor entra aqui quando a loja confirma as horas." },
    { id: "pago", name: "Recebido", text: <>{sent.length} Pix{way.length > 0 && <>. Mais <Money value={total(way.map((p) => ({ pay: p.total })))} /> a caminho</>}</>, value: total(sent.map((p) => ({ pay: p.total }))), list: sent, empty: "Seu primeiro Pix aparece aqui." },
  ];
  const step = STAGES.findIndex((s) => s.id === stage);
  const now = STAGES[step];
  // Missões publicadas em regras diferentes podem ter tolerâncias diferentes.
  const slacks = [...new Set(now.list.filter((i) => i.cut).map((i) => i.slack))];
  const shown = stage === "pago" ? way : pixes.slice(0, LAST);
  const open = (pix) => onSheet({ id: "pix", pix });

  // Funções que mais renderam entre todos os Pix.
  const works = sent.flatMap((p) => p.items);
  const tops = [...new Set(works.map((i) => i.role))].map((id) => { const of = works.filter((i) => i.role === id); return { id, name: role(id).name, text: count(jobsIn(of)), value: total(of), art: <RoleArt role={id} /> }; }).sort((a, b) => b.value - a.value).slice(0, TOP);

  const { planned } = weekPlan(data);
  const parts = [...(canAdvance || advanced > 0 ? [["Já antecipado", advanced]] : []), ["Disponível", ready], ["A confirmar", waiting], ["Reservado", planned]];
  const sum = parts.reduce((t, [, v]) => t + v, 0);
  const full = Math.max(sum, settings.meta, 1);
  const lack = settings.meta - sum;

  return (
    <div className={styles.screen}>
      <section data-guia="pix" className={styles.panel}>
        <div className={styles.copy}>
          <h2>{week.next ? `Próximo Pix, ${dayShort(week.date).toLowerCase()}` : `Pix de ${shortDate(week.date)}`}</h2>
          <p className={styles.value} style={fit(week.total)}><Money value={week.total} /></p>
          <p>{isSending(week) ? "Aguardando o envio." : week.empty ? "Nenhum Pix nesta semana." : week.next ? (left <= 0 ? "Sai hoje." : left === 1 ? "Falta 1 dia." : `Faltam ${left} dias.`) : count(week.items.length)}</p>
          {week.next && next.later.map((l) => <p key={l.date}>Mais <Money value={l.total} /> em {shortDate(l.date)}.</p>)}
          <div className={styles.act}>
            {week.next
              ? off ? <Button onClick={() => onTab("extrato")}>Ver extrato</Button> : ready > 0 && canAdvance ? <Button onClick={() => onSheet({ id: "antecipar" })}>Antecipar</Button> : <Button as={Link} href="/autonomo/missoes">Ver missões</Button>
              : week.empty ? <Button onClick={() => setAt(weeks.length - 1)}>Ver o próximo</Button> : <Button onClick={() => open(pixes.find((p) => p.id === week.id))}>Ver detalhes</Button>}
          </div>
        </div>
        <PayChart weeks={weeks} at={at} onAt={setAt} hidden={hidden} />
      </section>

      <PixAlert off={off} failed={money.failed} pix={settings.pix} ready={ready} next={next.date} onKey={() => onSheet({ id: "chave" })} onAdvance={canAdvance ? () => onSheet({ id: "antecipar" }) : null} />
      <HoldCard off={off} holds={money.holds} onOpen={(hold) => onSheet({ id: "retido", hold })} />

      <section data-guia="caminho" className={styles.flow} aria-label="Caminho do dinheiro">
        <div className={`${styles.stages} ${STAGES.some((s) => s.value >= 1000) ? styles.rich : ""}`} style={{ "--i": step }}>
          <span className={styles.lane} aria-hidden="true"><i key={step} /></span>
          {STAGES.map((s) => (
            <button key={s.id} type="button" aria-pressed={s.id === stage} className={s.id === stage ? styles.on : ""} onClick={() => setStage(s.id)}>
              <span className={part.name}><strong>{s.name}</strong><span>{s.text}</span></span>
              <b style={fit(s.value)}><Money value={s.value} /></b>
            </button>
          ))}
        </div>
        <div key={stage} className={styles.list} aria-live="polite">
          {!now.list.length ? <Empty action={now.link && <Link href={now.link[0]}>{now.link[1]}</Link>}>{now.empty}</Empty> : (
            <Paged items={stage === "pago" ? sent.slice(0, LAST) : now.list} size={PAGE} label={`Páginas, ${now.name.toLowerCase()}`}>{(slice, page) => <List key={page}>
              {stage === "pago" ? slice.map((p) => <PixRow key={p.id} pix={p} onOpen={() => open(p)} />) : slice.map((i) => (
                <li key={i.key}><div>
                  <span className={part.art}><RoleArt role={i.role} /></span>
                  <span className={part.name}><strong>{role(i.role).name}</strong><span>{i.place}. {dayShort(i.date)}{i.when && `, ${i.when}`}{i.analysis && ". Horários em análise"}{i.note && `. ${i.note}`}{next.later.length > 0 && i.due && !i.waiting && `. Pix de ${shortDate(i.due)}`}</span></span>
                  <b><Money value={i.pay} /></b>
                </div></li>
              ))}
            </List>}</Paged>
          )}
          {stage !== "pago" && slacks.length > 0 && <p className={styles.rule}>O valor segue as horas entre o check-in e o check-out. {slacks.length > 1 ? "Uma diferença pequena não muda nada." : slacks[0] ? slackText(slacks[0] / 60) : slackText(0)}</p>}
        </div>
        {!pixes.length && <div className={styles.last}><FirstSteps /></div>}
        {pixes.length < LAST && <div className={styles.last}><Openings title={pixes.length ? "Para o próximo Pix" : "Comece por estas missões"} /></div>}
        {pixes.length > 0 && (
          <div className={styles.last}>
            <div className={styles.head}>{shown.length > 0 && <h2>{stage === "pago" ? "Aguardando envio" : "Últimos Pix"}</h2>}<button type="button" onClick={() => onTab("extrato")}>Ver extrato</button></div>
            {shown.length > 0 && <List>{shown.map((p) => <PixRow key={p.id} pix={p} onOpen={() => open(p)} />)}</List>}
          </div>
        )}
      </section>

      <aside className={styles.side}>
        <Card title="Esta semana" action={!off && <button type="button" onClick={() => onSheet({ id: "meta" })}>Mudar meta</button>}>
          <div className={styles.fits}>
            <p className={styles.soft}>Se tudo for confirmado</p>
            <p className={styles.big} style={fit(sum)}><Money value={sum} /></p>
          </div>
          <span className={styles.stack} aria-hidden="true">{parts.map(([name, v]) => <i key={name} style={{ width: `${(v / full) * 100}%` }} />)}</span>
          <dl className={styles.legend}>
            {parts.map(([name, v]) => <div key={name}><dt><i aria-hidden="true" />{name}</dt><dd><Money value={v} /></dd></div>)}
            <div><dt>Meta</dt><dd><Money value={settings.meta} /></dd></div>
          </dl>
          <p className={styles.tip}>{lack <= 0 ? "Com isso, você bate a meta." : hidden ? "Ainda falta um pouco para a meta." : <>Faltam <Money value={lack} />, cerca de {count(Math.max(1, Math.round(lack / 18)), "hora", "horas")} de missão. {!off && <Link href="/autonomo/missoes">Ver missões</Link>}</>}</p>
        </Card>
        {tops.length > 0 && <Card title="O que mais rende" action={<button type="button" onClick={() => onTab("analise")}>Ver análise</button>}><Bars rows={tops} /></Card>}
        <Card title="Chave Pix" action={!off && <button type="button" onClick={() => onSheet({ id: "chave" })}>{settings.pix ? "Trocar" : "Cadastrar"}</button>}><p className={styles.key}>{!settings.pix ? "Nenhuma chave cadastrada" : hidden ? "•••" : mask(settings.pix)}</p></Card>
        <section className={styles.tax}>
          <h2>Os impostos são com você</h2>
          <p>Você trabalha por conta própria. Em Gastos, dá para separar uma parte do que recebe.</p>
          {!off && <button type="button" onClick={() => onTab("gastos")}>Separar uma parte</button>}
        </section>
      </aside>
    </div>
  );
}
