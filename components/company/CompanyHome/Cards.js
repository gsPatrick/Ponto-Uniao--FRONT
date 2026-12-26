"use client";
/** Blocos do Início da empresa. Cada um recebe só o que mostra. */
import { useState } from "react";
import Link from "next/link";
import Avatar from "@/components/atoms/Avatar/Avatar";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Counter from "@/components/atoms/Counter/Counter";
import Icon from "@/components/atoms/Icon/Icon";
import Stars from "@/components/atoms/Stars/Stars";
import Paged from "@/components/molecules/Paged/Paged";
import RatePerson from "@/components/company/CompanyTeam/RatePerson";
import { photoOf } from "@/lib/faces";
import PayChart from "@/components/organisms/PayChart/PayChart";
import { late } from "@/lib/company";
import { dayShort, monthName, role, time } from "@/lib/missions";
import { fit } from "@/lib/bills";
import { brl } from "@/lib/themes";
import styles from "./Cards.module.css";

const ACCOUNT = "/empresa/conta?aba=";
const FEW = 5;
const LAST = 3; // notas dadas que continuam à vista
const SAYS = { reservada: "Reservou", confirmada: "Vem hoje", presente: "Na loja", finalizada: "Terminou", falta: "Faltou", analise: "Em análise", barrada: "Não entrou" };
const state = (m, p) => late(m, p) || (["reservada", "confirmada"].includes(p.status) && p.late ? `Atrasa ${p.late} min` : SAYS[p.status]);

/** Quem vem hoje e onde cada pessoa está. */
export function Today({ team, onMission }) {
  const here = team.filter(({ p }) => p.status === "presente").length;
  return (
    <section className={styles.card}>
      <div className={styles.head}><h2>Quem vem hoje</h2>{here > 0 && <span>{here} na loja</span>}</div>
      {team.length ? (
        <Paged items={team} size={FEW} label="Páginas de quem vem hoje">{(part) => <ul className={styles.people}>
          {part.map(({ p, m }) => (
            <li key={`${m.id}${p.id}`}><button type="button" onClick={() => onMission(m.id)}>
              <Avatar name={p.name} src={photoOf(p)} className={styles.face} />
              <span><strong>{p.name}</strong>{role(m.role).name}, {time(m)}</span>
              <em className={p.status === "presente" ? styles.live : ""}>{state(m, p)}</em>
            </button></li>
          ))}
        </ul>}</Paged>
      ) : <div className={styles.calm}><BrandMark state="empty" /><p>Ninguém reservou para hoje.</p></div>}
    </section>
  );
}

/** Lugares ocupados por unidade. Tocar filtra o Início por ela. */
export function Units({ units, picked, edit, onPick }) {
  return (
    <section className={styles.card}>
      <div className={styles.head}><h2>Suas unidades</h2>{edit && <Link href={`${ACCOUNT}unidades`}>{units.length ? "Editar" : "Cadastrar unidade"}</Link>}</div>
      <p className={styles.soft}>{units.length ? "Lugares ocupados nos próximos 7 dias." : "Nenhuma unidade cadastrada. É o endereço que a pessoa recebe ao reservar."}</p>
      <Paged items={units} size={FEW} label="Páginas de unidades">{(part) => <ul className={styles.units}>
        {part.map((u) => (
          <li key={u.id}><button type="button" aria-pressed={picked === u.id} onClick={() => onPick(u.id)}>
            <span className={styles.line}><strong>{u.nome}</strong><b>{u.seats ? `${u.taken} de ${u.seats}` : "Sem missão"}</b></span>
            <span className={styles.track} style={{ "--a": u.seats ? u.taken / u.seats : 0 }} aria-hidden="true"><i /><b /></span>
          </button></li>
        ))}
      </ul>}</Paged>
    </section>
  );
}

/** Gasto mês a mês, somando todas as unidades. */
export function Months({ months }) {
  const [at, setAt] = useState(months.length - 1);
  const month = months[at];
  return (
    <section className={styles.months}>
      <div>
        <h2>Gasto por mês</h2>
        <p className={styles.big} style={fit(month.total)}><Counter value={month.total} /></p>
        <p>{monthName(month.key)}{month.now ? ", até agora" : month.empty && ", sem gasto"}</p>
      </div>
      <PayChart span={12} weeks={months} at={at} onAt={setAt} label="Gasto por mês" className={styles.chart} />
    </section>
  );
}

/** Uma pessoa por vez; ao dar a nota, entra a próxima. No fim da fila, ficam as últimas notas dadas. */
export function Rate({ queue, given, onMission }) {
  const next = queue[0];
  const title = next ? "Como foi o trabalho?" : given.length ? "Tudo avaliado" : "Avaliações";
  return (
    <section className={styles.card}>
      <div className={styles.head}><h2>{title}</h2>{queue.length > 1 && <span>Faltam {queue.length}</span>}</div>
      {next ? (
        <div key={`${next.m.id}${next.p.id}`} className={styles.rate}>
          <div className={styles.who}><Avatar name={next.p.name} src={photoOf(next.p)} /><p><strong>{next.p.name}</strong>{role(next.m.role).name}, {next.m.unit}. {dayShort(next.m.date)}</p></div>
          <RatePerson m={next.m} p={next.p} />
        </div>
      ) : given.length ? (
        <>
          <p className={styles.soft}>As últimas notas que você deu.</p>
          <ul className={styles.given}>
            {given.slice(0, LAST).map(({ p, m }) => (
              <li key={`${m.id}${p.id}`}><button type="button" onClick={() => onMission(m.id)}>
                <Avatar name={p.name} src={photoOf(p)} className={styles.face} />
                <span><strong>{p.name}</strong><small>{role(m.role).name}. {dayShort(m.date)}</small>{p.ratingText && <q>{p.ratingText}</q>}</span>
                <Stars n={p.rating} />
              </button></li>
            ))}
          </ul>
        </>
      ) : <div className={styles.calm}><BrandMark state="rest" /><p>Quem terminar uma missão aparece aqui para você dar a nota.</p></div>}
    </section>
  );
}

/** Quanto do limite do mês já foi: trabalhado e reservado. */
export function Limit({ limit, done, booked, edit }) {
  const left = limit - done - booked;
  // Passou: a barra inteira é o gasto, e o vermelho começa onde o limite acabou ou onde começam as reservas.
  const full = Math.max(limit, done + booked);
  const a = Math.min(done, limit) / full;
  const b = left < 0 ? 1 - a : booked / full;
  return (
    <div className={styles.limit}>
      <p className={styles.line}><strong>Limite do mês</strong>{edit ? <Link href={`${ACCOUNT}cobranca`}>{brl(limit)}<span className="sr-only">, mudar limite</span><Icon name="next" size={16} /></Link> : <b>{brl(limit)}</b>}</p>
      <span className={`${styles.track} ${styles.two} ${left < 0 ? styles.over : ""}`} style={{ "--a": a, "--b": b }} aria-hidden="true"><i /><i /><b /></span>
      <p className={left < 0 ? styles.warn : styles.soft}>{left < 0 ? `Passou ${brl(-left)} do limite, contando as reservas.` : `Sobram ${brl(left)} em todas as unidades.`}</p>
    </div>
  );
}

/** Paga antes: quanto cada unidade ainda tem. O extrato e a recarga ficam em Faturas. */
export function Balance({ units }) {
  const total = units.reduce((t, u) => t + u.value, 0);
  return (
    <>
      <div>
        <h2 className={styles.label}>{units.length === 1 ? `Saldo, ${units[0].nome}` : "Saldo das unidades"}</h2>
        <p className={styles.big} style={fit(total)}><Counter value={total} /></p>
      </div>
      {units.length > 1 && <Paged items={units} size={FEW} label="Páginas de saldo">{(part) => <ul className={styles.wallets}>{part.map((u) => <li key={u.id} className={styles.line}><strong>{u.nome}</strong><b>{brl(u.value)}</b></li>)}</ul>}</Paged>}
      {units.some((u) => u.value <= 0) && <p className={styles.soft}>Unidade sem saldo não publica missão.</p>}
      <Link href="/empresa/faturas" className={styles.go}>Ver saldo<Icon name="next" /></Link>
    </>
  );
}
