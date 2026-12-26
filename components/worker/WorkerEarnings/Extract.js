"use client";
/** Extrato: todos os Pix por mês, com busca e filtros, informe do ano e contestações. */
import { useState } from "react";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import { Empty } from "@/components/app/Page/Page";
import Paged from "@/components/molecules/Paged/Paged";
import Select from "@/components/atoms/Select/Select";
import Chips from "@/components/molecules/Chips/Chips";
import Problem from "@/components/app/Problem/Problem";
import useAction from "@/hooks/useAction";
import { LIVE } from "@/lib/api";
import { count, monthKey, monthName, role, shortDate } from "@/lib/missions";
import { notify } from "@/lib/notify";
import { useRules } from "@/services/rules";
import { finds, isSending, jobsIn, payDay, settledOnly } from "@/lib/worker";
import { act } from "@/services/act";
import { exportStatement, withdrawEarning } from "@/services/money";
import Blank from "@/components/app/Blank/Blank";
import FirstSteps from "@/components/app/FirstSteps/FirstSteps";
import Openings from "@/components/worker/Openings/Openings";
import { HoldHelp, HoldList, isHeld } from "./Holds";
import { slackText } from "./hours";
import { Card, List, Money, PixRow } from "./parts";
import styles from "./Extract.module.css";

const KINDS = [["tudo", "Tudo"], ["repasse", "Repasses"], ["antes", "Antecipados"]];
/** Lida na hora: a equipe pode trocar as regras. */
const faq = (rules) => [
  ["Quando o Pix cai?", "Uma vez por semana, com as missões que a loja já confirmou."],
  ["Por que um valor está a confirmar?", "Depois do check-out, a loja confere as horas. Quando ela confirma, ele fica disponível e entra no próximo Pix."],
  ["Entrei depois ou saí antes. E agora?", `O valor segue as horas entre o check-in e o check-out. ${slackText(rules.TOLERANCE)}`],
  ["Algumas missões pagam adicional?", "Sim. A loja pode oferecer uma porcentagem a mais sobre a hora, por exemplo de madrugada ou no domingo. O valor da missão já mostra tudo somado."],
  rules.ADVANCE && ["Antecipar tem taxa?", rules.ADVANCE_FEE ? `Sim, de ${rules.ADVANCE_FEE.toLocaleString("pt-BR")}% sobre o que você escolher. Você vê quanto custa, quanto recebe e até quando cai antes de confirmar.` : "Não. Você recebe o valor inteiro."],
  ["A taxa ou o dia do Pix pode mudar?", "Pode, mas só para o que vier depois. O que já foi confirmado ou pedido continua como estava."],
  ["O Pix foi devolvido. E agora?", "O valor volta sozinho para o próximo Pix. Confira a sua chave no Resumo de Ganhos."],
  ["Minha chave Pix está errada. E agora?", "Troque no Resumo de Ganhos, em Chave Pix. A nova vale para todo Pix que ainda não foi enviado."],
].filter(Boolean);
const FEW = 4;
const paid = (list) => list.reduce((t, p) => t + p.total, 0);

const PAGE = 10;
const CASES = 4;
const DONE = { aceita: "Aceita", negada: "Não aceita" };
/** O que a pessoa contestou e a resposta da equipe. Respondida, não dá mais para retirar. */
function Cases({ list, off }) {
  const { run, problem } = useAction();
  const drop = async (c) => { if (await run(() => act("withdrawEarning", withdrawEarning, c.id))) notify("Contestação retirada."); };
  return (
    <>
      <Paged items={list} size={CASES} label="Páginas de contestações">{(part) => <ul className={styles.cases}>
        {part.map((c) => (
          <li key={c.id}>
            <div><strong>{c.motivo}</strong><p>{role(c.item.role).name}, {shortDate(c.item.date)}. {DONE[c.situacao] ? `${DONE[c.situacao]}.` : `Em análise desde ${shortDate(c.data)}.`}</p>
              {c.situacao === "aceita" && c.credito > 0 && <p><b><Money value={c.credito} /></b> a mais, em um Pix próprio.</p>}
              {c.resposta && <p>{c.resposta}</p>}</div>
            {!DONE[c.situacao] && !off && <button type="button" onClick={() => drop(c)}>Retirar</button>}
          </li>
        ))}
      </ul>}</Paged>
      <Problem problem={problem} />
    </>
  );
}
const CHIPS = 6; // mais meses que isso viram uma lista
export default function Extract({ data, settings, money, onSheet }) {
  const { pixes, holds } = money;
  const openHold = (hold) => onSheet({ id: "retido", hold });
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState("tudo");
  const [month, setMonth] = useState("todos");
  const [open, setOpen] = useState(-1);
  const all = useAction();
  const early = money.canAdvance || pixes.some((p) => p.early); // sem antecipar, o filtro só fica para quem já antecipou
  const doc = useAction();
  const { values: rules } = useRules();
  const csv = (how, list, name) => how.run(() => act("exportStatement", exportStatement, name, list));
  const months = [...new Set(pixes.map((p) => monthKey(payDay(p))))].sort().reverse();
  const q = query.trim();
  const list = pixes.filter((p) => (kind === "tudo" || (kind === "antes") === !!p.early) && (month === "todos" || monthKey(payDay(p)) === month) && (!q || p.items.some((i) => finds({ ...i, unit: "" }, q))));
  const way = list.filter(isSending);
  const sent = settledOnly(list); // o Pix que espera o envio fica na lista, fora do total e da planilha
  const clear = () => { setQuery(""); setKind("tudo"); setMonth("todos"); };
  const flagged = (p) => settings.contestados.some((c) => c.pix === p.id && !DONE[c.situacao]);
  // No informe entra só o que já foi enviado.
  const sure = settledOnly(pixes);
  const year = sure.map(payDay).sort().at(-1)?.slice(0, 4);
  const thisYear = sure.filter((p) => payDay(p).startsWith(year));

  return (
    <div className={styles.screen}>
      {!pixes.length ? (
        <div className={styles.first}>
          <Blank title="Seu primeiro Pix vai aparecer aqui." text="Cada repasse entra com a data, as missões que ele pagou e um comprovante para baixar." />
          {holds.length > 0 && <section className={styles.main}><HoldList holds={holds} onOpen={openHold} /></section>}
          <FirstSteps />
          <section className={styles.main}><Openings title="Comece por estas missões" /></section>
        </div>
      ) : <section className={styles.main}>
        <HoldList holds={holds} onOpen={openHold} />
        <label className={styles.search}><Icon name="search" /><span className="sr-only">Buscar por função ou loja</span>
          <input type="search" placeholder="Função ou loja" value={query} onChange={(e) => setQuery(e.target.value)} /></label>
        <div className={styles.filters}>
          {early && <Chips label="Tipo de Pix" options={KINDS} value={kind} onChange={setKind} />}
          {months.length > CHIPS
            ? <Select label="Mês" options={[["todos", "Todos os meses"], ...months.map((m) => [m, monthName(m)])]} value={month} onChange={setMonth} />
            : <Chips label="Mês" options={[["todos", "Todos os meses"], ...months.map((m) => [m, monthName(m).split(" ")[0]])]} value={month} onChange={setMonth} />}
        </div>
        <div className={styles.total}>
          <p aria-live="polite"><strong><Money value={paid(sent)} /></strong>{count(sent.length, "Pix", "Pix")}, {count(jobsIn(sent.flatMap((p) => p.items)))}{way.length > 0 && <>. Mais <Money value={paid(way)} /> a caminho</>}</p>
          {sent.length > 0 && <Button variant="secondary" status={all.status} onClick={() => csv(all, sent, "extrato")}>Baixar</Button>}
        </div>
        <Problem problem={all.problem} onRetry={() => csv(all, sent, "extrato")} />
        {list.length ? <Paged items={list} size={PAGE} label="Páginas do extrato" reset={`${kind}${month}${q}`}>{(slice) => [...new Set(slice.map((p) => monthKey(payDay(p))))].sort().reverse().map((m) => {
          const inside = slice.filter((p) => monthKey(payDay(p)) === m);
          return (
            <div key={m} className={styles.month}>
              <h2>{monthName(m)}<span><Money value={paid(sent.filter((p) => monthKey(payDay(p)) === m))} /></span></h2>
              <List>{inside.map((p) => <PixRow key={p.id} pix={p} flag={flagged(p) && "Em análise"} onOpen={() => onSheet({ id: "pix", pix: p })} />)}</List>
            </div>
          );
        })}</Paged> : <Empty action={<button type="button" className={styles.link} onClick={clear}>Limpar filtros</button>}>{q ? `Nenhum Pix com “${q}”.` : "Nenhum Pix assim por enquanto."}</Empty>}
        {pixes.length < FEW && <div className={styles.more}><Openings title="Para o próximo Pix" /></div>}
      </section>}

      <aside className={styles.side}>
        {thisYear.length > 0 && (
          <Card title={`Informe de ${year}`}>
            <p>Quanto você recebeu em cada mês, para a sua declaração.</p>
            <dl className={styles.table}>
              {months.filter((m) => thisYear.some((p) => monthKey(payDay(p)) === m)).map((m) => <div key={m}><dt>{monthName(m).split(" ")[0]}</dt><dd><Money value={paid(thisYear.filter((p) => monthKey(payDay(p)) === m))} /></dd></div>)}
              <div><dt>Total</dt><dd><Money value={paid(thisYear)} /></dd></div>
            </dl>
            <Problem problem={doc.problem} onRetry={() => csv(doc, thisYear, `informe-${year}`)} />
            <Button full variant="secondary" status={doc.status} onClick={() => csv(doc, thisYear, `informe-${year}`)}>Baixar informe</Button>
            {pixes.some(isSending) && <p className={styles.note}>O Pix que ainda não foi enviado entra aqui depois do envio.</p>}
            {!LIVE && <p className={styles.note}>Demonstração, sem valor fiscal.</p>}
          </Card>
        )}
        {!holds.some(isHeld) && <Card title="Quando um valor é retido"><HoldHelp holds={holds} items={money.items} next={{ ...data.next, date: money.next.date }} /></Card>}
        <Card title="Contestações">
          {settings.contestados.length ? <Cases list={settings.contestados} off={money.off} /> : <p>{money.off ? "Nenhuma contestação." : "Se um valor vier errado, você diz aqui qual missão e o que aconteceu."}</p>}
          {pixes.length > 0 && !money.off && <Button full variant="quiet" onClick={() => onSheet({ id: "contestar" })}>Contestar um valor</Button>}
        </Card>
        <Card title="Dúvidas">
          <ul className={styles.faq}>
            {faq(rules).map(([ask, answer], i) => (
              <li key={ask} className={i === open ? styles.open : ""}>
                <h3><button type="button" aria-expanded={i === open} aria-controls={`pix-${i}`} onClick={() => setOpen(i === open ? -1 : i)}>{ask}<Icon name="down" size={18} /></button></h3>
                <div id={`pix-${i}`} className={styles.answer}><p>{answer}</p></div>
              </li>
            ))}
          </ul>
        </Card>
      </aside>
    </div>
  );
}
