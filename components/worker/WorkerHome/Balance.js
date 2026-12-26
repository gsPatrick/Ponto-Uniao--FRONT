/** Seu saldo: o que já é da pessoa, quando cai, o que ainda vem e a meta da semana. Os números são os de Ganhos (WorkerEarnings/money.js). */
import Link from "next/link";
import Button from "@/components/atoms/Button/Button";
import Counter from "@/components/atoms/Counter/Counter";
import Icon from "@/components/atoms/Icon/Icon";
import { dayShort, shortDate } from "@/lib/missions";
import { fit } from "@/lib/themes";
import cards from "./Cards.module.css";
import styles from "./Balance.module.css";

const Money = ({ value, hidden }) => (hidden ? <span aria-label="Valor oculto">R$ •••</span> : <Counter value={value} />);

/** Quando o saldo cai. Com regras diferentes, parte pode cair em um dia e parte em outro. */
function When({ money: { ready, next }, pix, hidden }) {
  const day = dayShort(next.date).toLowerCase();
  if (!ready) return <p className={cards.soft}>O próximo Pix é {day}.</p>;
  if (!pix) return <p className={styles.warn}>Falta a sua chave Pix para ele cair. <Link href="/autonomo/ganhos">Cadastrar chave</Link></p>;
  if (!next.later.length) return <p className={cards.soft}>Cai no Pix de {day}.</p>;
  if (hidden) return <p className={cards.soft}>O primeiro Pix é {day}.</p>;
  return <>
    <p className={cards.soft}><Counter value={next.total} /> no Pix de {day}.</p>
    {next.later.map((l) => <p key={l.date} className={cards.soft}><Counter value={l.total} /> no Pix de {shortDate(l.date)}.</p>)}
  </>;
}

export default function Balance({ money, plan, goal, pix, hidden, onHide, onGoal, onAdvance }) {
  const got = Math.min(1, plan.done / goal);
  const next = Math.min(1 - got, plan.planned / goal);
  const left = goal - plan.done - plan.planned;
  // O que não existe agora não ocupa linha; os dois primeiros ficam sempre, para a pessoa saber onde o dinheiro está.
  const rows = [["A confirmar", money.waiting, true], ["Reservado", money.reserved, true], ["Já antecipado", money.advanced], ["Em análise", money.held], ["Pix a caminho", money.sending]].filter(([, v, always]) => always || v > 0);
  return (
    <section className={`${cards.money} ${styles.card}`} aria-label="Seu saldo">
      <div className={cards.fits}>
        <div className={styles.top}><h2 className={cards.label}>Seu saldo</h2><button type="button" className={styles.eye} aria-pressed={hidden} aria-label={hidden ? "Mostrar valores" : "Ocultar valores"} onClick={onHide}><Icon name="eye" size={22} /></button></div>
        <p className={`${cards.value} ${hidden ? cards.hidden : ""}`} style={fit(money.ready)}><Money value={money.ready} hidden={hidden} /></p>
        <When money={money} pix={pix} hidden={hidden} />
      </div>
      <dl className={styles.rows}>{rows.map(([name, value]) => <div key={name}><dt>{name}</dt><dd><Money value={value} hidden={hidden} /></dd></div>)}</dl>
      <div className={cards.goal}>
        <p className={cards.goalTop}><strong>Meta da semana</strong><button type="button" onClick={onGoal}><Money value={goal} hidden={hidden} /><span className="sr-only">, mudar meta</span><Icon name="next" size={16} /></button></p>
        <span className={cards.track} style={{ "--a": got, "--b": next }} aria-hidden="true"><i /><i /><b /></span>
        <p className={cards.soft}>{hidden ? "Valores ocultos." : left > 0
          ? <>Feito: <Counter value={plan.done} />.{plan.planned > 0 && <> Reservado para esta semana: <Counter value={plan.planned} />.</>} Faltam <Counter value={left} />.</>
          : plan.done >= goal ? "Meta batida. Boa!" : "Com as reservas, você chega na meta."}</p>
      </div>
      <div className={styles.act}>
        {onAdvance && <Button onClick={onAdvance}>Antecipar</Button>}
        <Link href="/autonomo/ganhos">Ver ganhos</Link>
      </div>
    </section>
  );
}
