"use client";
/** O dinheiro no Início do admin: o que tem prazo, o que está na conta e não é dele, e o ganho do mês. */
import Counter from "@/components/atoms/Counter/Counter";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Icon from "@/components/atoms/Icon/Icon";
import Link from "next/link";
import { incoming, money, moneyText, toPay } from "@/lib/admin/queues";
import { monthKey, monthName, parse, today } from "@/lib/missions";
import { brl, fit } from "@/lib/themes";
import styles from "./Money.module.css";

const Value = ({ value, hidden }) => (hidden ? <span aria-label="Valor oculto">R$ •••</span> : <Counter value={value} />);
const Line = ({ name, text, value, hidden, href, className = "" }) => <div className={`${className} ${href ? styles.to : ""}`}><dt><strong>{href ? <Link href={href}>{name}</Link> : name}</strong>{text}</dt><dd><Value value={value} hidden={hidden} /></dd></div>;
const dayMonth = (d) => parse(d).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
const count = (n, um, muitos) => `${n.toLocaleString("pt-BR")} ${n === 1 ? um : muitos}`;

/** Cada linha é uma fila; vira link quando a tela dela existe. */
const Queue = ({ q, hidden, href }) => {
  const inside = <><Icon name={q.icon} size={22} /><span><strong>{q.name}</strong><span className={styles.detail}>{moneyText(q)}</span>{q.dentro && <span className={styles.within}>Já contado acima</span>}</span><b><Value value={q.total} hidden={hidden} /></b>{href && <span className={styles.go}><Icon name="next" size={18} /></span>}</>;
  return <li className={q.atrasado ? styles.late : ""}>{href ? <Link href={href}>{inside}</Link> : <div>{inside}</div>}</li>;
};
export function Pay({ filas, semChave, hidden, onHide, hrefOf = () => "", className }) {
  const rows = money(filas), total = toPay(filas);
  return (
    <section className={`${styles.pay} ${className}`}>
      <div className={styles.head}><h2>Pix para fazer</h2><button type="button" aria-pressed={hidden} aria-label="Ocultar valores" onClick={onHide}><Icon name="eye" size={24} /></button></div>
      <p className={styles.value} style={fit(total)}><Value value={total} hidden={hidden} /></p>
      {rows.length ? (
        <ul>
          {rows.map((q) => <Queue key={q.id} q={q} hidden={hidden} href={hrefOf(q)} />)}
        </ul>
      ) : <div className={styles.calm}><BrandMark state="join" /><p>Nenhum Pix esperando por você.</p></div>}
      {semChave.length > 0 && <p className={styles.aside}>{count(semChave.length, "pessoa está", "pessoas estão")} sem chave Pix, com <Value value={semChave.reduce((t, p) => t + Math.round(p.total * 100), 0) / 100} hidden={hidden} /> a receber. Só entram aqui quando cadastrarem uma.</p>}
    </section>
  );
}

/** O dinheiro que entra das empresas. Separado do Pix das pessoas. */
export function Income({ filas, hidden, hrefOf = () => "", className }) {
  const rows = incoming(filas), total = rows.reduce((t, q) => t + Math.round(q.total * 100), 0) / 100;
  return (
    <section className={`${styles.block} ${className}`}>
      <h2>Para entrar das empresas</h2>
      <p className={styles.value} style={fit(total)}><Value value={total} hidden={hidden} /></p>
      {rows.length ? <dl className={styles.lines}>{rows.map((q) => <Line key={q.id} name={q.name} text={moneyText(q)} value={q.total} hidden={hidden} href={hrefOf(q)} />)}</dl> : <p className={styles.none}>Nenhuma recarga para conferir e nenhuma fatura vencida.</p>}
    </section>
  );
}

export function Hold({ caixa, hidden, className }) {
  const { empresas, pessoas, naoESeu } = caixa;
  const parts = [
    { id: "saldo", name: "Saldo das empresas", text: count(empresas.quantas, "empresa com saldo", "empresas com saldo"), value: empresas.saldo },
    { id: "reservado", name: "Reservado em missões", text: "Já separado, ainda não trabalhado", value: empresas.reservado },
    { id: "pessoas", name: "Das pessoas", text: hidden ? "Ganhos a pagar" : `${brl(pessoas.naFila)} já na fila do Pix`, value: pessoas.total },
  ];
  return (
    <section className={`${styles.block} ${className}`}>
      <h2>Está na conta, mas não é seu</h2>
      <p className={styles.value} style={fit(naoESeu)}><Value value={naoESeu} hidden={hidden} /></p>
      <div className={styles.split} aria-hidden="true">{naoESeu > 0 && parts.filter((p) => p.value > 0).map((p) => <span key={p.id} className={styles[p.id]} style={{ flexGrow: p.value / naoESeu }} />)}</div>
      <dl className={styles.lines}>
        {parts.map((p) => <Line key={p.id} {...p} hidden={hidden} className={styles[`k-${p.id}`]} />)}
        {empresas.devendo > 0 && <Line name="Saldo negativo" text="Empresas que devem. Fora da soma" value={empresas.devendo} hidden={hidden} />}
      </dl>
    </section>
  );
}

export function Gain({ ganho, hidden, className }) {
  const { total, missoes, antecipacoes, previsto } = ganho;
  const parts = [["saldo", missoes.taxa], ["reservado", antecipacoes.taxa]].filter(([, v]) => v > 0);
  return (
    <section className={`${styles.block} ${className}`}>
      <h2>Seu ganho em {monthName(monthKey(today())).toLowerCase()}</h2>
      <p className={styles.value} style={fit(total)}><Value value={total} hidden={hidden} /></p>
      <div className={styles.split} aria-hidden="true">{parts.map(([id, v]) => <span key={id} className={styles[id]} style={{ flexGrow: v / total }} />)}</div>
      <dl className={styles.lines}>
        <Line name="Taxa das missões" text={count(missoes.quantas, "missão confirmada", "missões confirmadas")} value={missoes.taxa} hidden={hidden} className={styles["k-saldo"]} />
        <Line name="Taxa das antecipações" text={count(antecipacoes.quantas, "pedido pago", "pedidos pagos")} value={antecipacoes.taxa} hidden={hidden} className={styles["k-reservado"]} />
        <Line name="Ainda pode entrar" text={`${count(previsto.missoes, "missão reservada", "missões reservadas")}. Fora da soma`} value={previsto.taxa} hidden={hidden} />
      </dl>
    </section>
  );
}

const IN = [["recargas", "Recargas"], ["faturas", "Faturas"], ["adicionado", "Saldo posto pela equipe"], ["correcoes", "Correções"]], OUT = [["pix", "Pix das pessoas"], ["empresas", "Saldo devolvido a empresas"]];
/** Do que é feito cada total da conta, sem o que é zero. */
const Pieces = ({ names, values, hidden }) => names.filter(([k]) => values[k]).map(([k, name]) => <span key={k}>{name}{!hidden && ` ${values[k] < 0 ? "−\u00a0" : ""}${brl(Math.abs(values[k])).replace(/\s/g, "\u00a0")}`}</span>);
/** A conta que fecha: tinha, mais o que entrou, menos o que saiu, é o que tem agora. Só o que passou pelo sistema. */
export function Ledger({ conta, periodo, hidden, className }) {
  const dias = Math.round((parse(periodo.ate) - parse(periodo.de)) / 864e5) + 1, { comeco, entrou, saiu, fim } = conta;
  return (
    <section className={`${styles.block} ${className}`}>
      <div className={styles.top}><h2>Passou pelo sistema</h2><p>Em {dias} dias</p></div>
      <dl className={`${styles.lines} ${styles.sums}`}>
        <Line name={`Tinha em ${dayMonth(periodo.de)}`} value={comeco} hidden={hidden} />
        <div><dt><strong>Entrou</strong><Pieces names={IN} values={entrou} hidden={hidden} /></dt><dd>+&nbsp;<Value value={entrou.total} hidden={hidden} /></dd></div>
        <div><dt><strong>Saiu</strong><Pieces names={OUT} values={saiu} hidden={hidden} /></dt><dd>−&nbsp;<Value value={saiu.total} hidden={hidden} /></dd></div>
        <Line name="Tem agora" value={fim} hidden={hidden} className={styles.now} />
      </dl>
      <p className={styles.not}>Não é o saldo do banco. Tarifa do banco e dinheiro que você tirou não entram aqui.</p>
    </section>
  );
}
