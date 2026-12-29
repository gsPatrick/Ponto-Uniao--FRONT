"use client";
/** Blocos do Início. Cada um recebe só o que mostra; a tela decide a ordem. */
import { useState } from "react";
import Link from "next/link";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Counter from "@/components/atoms/Counter/Counter";
import Icon from "@/components/atoms/Icon/Icon";
import DayStrip from "@/components/molecules/DayStrip/DayStrip";
import PayChart from "@/components/organisms/PayChart/PayChart";
import { fullTime } from "@/components/worker/WorkerMission/say";
import { addDays, role, shortDate, weekday } from "@/lib/missions";
import { fit } from "@/lib/themes";
import { useRules } from "@/services/rules";
import { needsShirt, shirtToBook } from "@/lib/booking";
import { freeRoles, openRoles } from "@/components/worker/WorkerProfile/sealData";
import { grade, settledOnly } from "@/lib/worker";
import { shirtTerms } from "@/lib/shirt";
import styles from "./Cards.module.css";

const Money = ({ value, hidden }) => (hidden ? <span aria-label="Valor oculto">R$ •••</span> : <Counter value={value} />);
const jobs = (n) => (n ? `${n} ${n === 1 ? "missão" : "missões"}` : "Livre");

export const QuickList = ({ items }) => (
  <ul className={styles.quick}>
    {items.map(({ icon, name, text, ...rest }) => {
      const Tag = rest.href ? Link : "button";
      return <li key={name}><Tag {...rest} {...(!rest.href && { type: "button" })}><span className={styles.icon}><Icon name={icon} size={24} /></span><span><strong>{name}</strong><span className={styles.sub}>{text}</span></span></Tag></li>;
    })}
  </ul>
);
export const Shortcuts = ({ onSos }) => (
  <QuickList items={[
    { icon: "filter", name: "Filtrar", text: "Suas preferências de missões", href: "/autonomo/missoes?filtros=1" },
    { icon: "doc", name: "Extrato", text: "Pix e comprovantes", href: "/autonomo/ganhos?aba=extrato" },
    { icon: "help", name: "Ajuda", text: "Dúvidas e suporte", href: "/autonomo/configuracoes?topico=ajuda" },
    { icon: "phone", name: "Emergência", text: "SAMU, Bombeiros e Polícia", onClick: onSos },
  ]} />
);

/** Sete dias. Dia com missão abre a missão; dia livre mostra as missões dele. */
export function Week({ day, mine, jobsOn, picked, onMission, onDay }) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(day, i));
  const of = (d) => mine.filter(({ m, me }) => m.date === d && !m.canceled && !["falta", "barrada"].includes(me.status));
  const pick = (d) => { const first = of(d)[0]; if (first) onMission(first.m.id); else onDay(d); };
  return (
    <section className={styles.week}>
      <h2 className={styles.title}>Sua semana</h2>
      <div className={styles.strip}>
        <DayStrip days={days} selected={picked} on={days.filter((d) => of(d).length)} label="Sua semana" onPick={pick}
          hint={(d) => { const m = of(d)[0]?.m; return m ? `${role(m.role).name}, ${fullTime(m)}` : jobs(jobsOn(d)); }} />
      </div>
      <ol className={styles.days}>
        {days.map((d) => {
          const list = of(d);
          const first = list[0]?.m;
          const n = jobsOn(d);
          return (
            <li key={d} className={first ? "" : styles.free}>
              <span className={styles.date}><strong>{weekday(d)}</strong> {shortDate(d)}</span>
              <BrandMark key={String(!!first)} state={first ? "join" : "empty"} />
              {first || n
                ? <button type="button" aria-pressed={first ? undefined : d === picked} onClick={() => pick(d)}><strong>{first ? role(first.role).name : jobs(n)}</strong>{first ? <>{fullTime(first)}{list.length > 1 && ` e mais ${list.length - 1}`}</> : null}</button>
                : <span>Livre</span>}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export function Pays({ weeks, hidden }) {
  const [picked, setAt] = useState(null), at = Math.min(picked ?? Infinity, weeks.length - 1); // a lista pode encolher com a tela aberta
  const week = weeks[at];
  return (
    <section className={styles.pays}>
      <div className={styles.fits}>
        <h2 className={styles.title}>Seus repasses</h2>
        <p>{week.empty ? `Sem Pix em ${shortDate(week.date)}` : week.next ? (week.total ? `Você recebe em ${shortDate(week.date)}` : `Próximo Pix em ${shortDate(week.date)}`) : `Você recebeu em ${shortDate(week.date)}`}</p>
        <p className={styles.big} style={fit(week.total)}><Money value={week.total} hidden={hidden} /></p>
      </div>
      <PayChart weeks={weeks} at={at} onAt={setAt} hidden={hidden} className={styles.chart} />
    </section>
  );
}

export function Steps({ settings, trainings, onTrain }) {
  const { values } = useRules();
  const steps = [
    needsShirt(values) && { id: "camiseta", name: "Receber a camiseta", text: `${shirtToBook(values) ? "Sem ela, não dá para reservar." : "É obrigatória para fazer o check-in."} ${shirtTerms(values)}`, done: !!settings.camisetaEm, href: "/autonomo/camiseta" },
    { id: "foto", name: "Colocar uma foto", text: "Ajuda a loja a reconhecer você.", done: !!settings.foto, href: "/autonomo/perfil#dados" },
    { id: "apelido", name: "Dizer como quer ser chamado", text: "É o nome que a loja vai usar.", done: !!settings.apelido, href: "/autonomo/perfil#dados" },
    { id: "contato", name: "Contato de emergência", text: "Quem avisar se algo acontecer.", done: !!settings.contatoTelefone, href: "/autonomo/perfil#dados" },
    { id: "padaria", name: "Treinamento de padaria", text: "Libera mais missões para você.", done: trainings.includes("padaria"), onClick: () => onTrain("padaria") },
  ].filter(Boolean);
  return <Checklist title="Complete seu perfil" full="Perfil completo" steps={steps} />;
}
/** Passos com href ou onClick; o ponto cai no U dos que já estão feitos. */
export function Checklist({ title, full, steps }) {
  const done = steps.filter((s) => s.done).length;
  return (
    <section className={styles.steps}>
      <div className={styles.head}><h2 className={styles.title}>{done === steps.length ? full : title}</h2><span>{done} de {steps.length}</span></div>
      <ul>
        {steps.map(({ id, name, text, done: ok, ...rest }) => {
          const Tag = ok ? "div" : rest.href ? Link : "button";
          return (
            <li key={id}>
              <Tag {...(!ok && rest)} {...(Tag === "button" && { type: "button" })} className={ok ? styles.done : ""}>
                <BrandMark key={String(ok)} state={ok ? "join" : "empty"} />
                <span><strong>{name}</strong>{ok ? "Feito" : text}</span>{!ok && <Icon name="next" />}
              </Tag>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function Numbers({ data, hidden }) {
  const { worker } = data, paid = settledOnly(data.paid);
  const open = freeRoles(data).length;
  const got = paid.reduce((t, w) => t + w.items.reduce((x, i) => x + i.pay, 0), 0);
  return (
    <section className={styles.numbers}>
      <h2 className={styles.title}>Seu desempenho</h2>
      <dl className={styles.stats}>
        <div><dt>Nota das lojas</dt><dd>{grade(worker)}</dd></div>
        <div><dt>Missões feitas</dt><dd>{worker.done.toLocaleString("pt-BR")}</dd></div>
        <div><dt>Funções liberadas</dt><dd>{open} <small>de {openRoles().length}</small></dd></div>
        <div><dt>{paid.length ? `Últimos ${paid.length} repasses` : "Repasses recebidos"}</dt><dd style={fit(got)}><Money value={got} hidden={hidden} /></dd></div>
      </dl>
    </section>
  );
}

export const Care = () => (
  <aside className={styles.care}>
    <BrandMark state="rest" />
    <p><strong>Você trabalha por conta própria.</strong> Segurança, deslocamento e impostos são cuidados seus.</p>
    <a href="/conta-propria" target="_blank" rel="noopener">Entender melhor<span className="sr-only"> (abre em outra aba)</span></a>
  </aside>
);
