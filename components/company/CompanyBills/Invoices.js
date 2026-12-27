"use client";
/** Faturas: o que a empresa deve agora, o mês que está correndo e tudo o que já foi cobrado. ?fatura=id abre uma direto. */
import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import Counter from "@/components/atoms/Counter/Counter";
import Icon from "@/components/atoms/Icon/Icon";
import Select from "@/components/atoms/Select/Select";
import Blank from "@/components/app/Blank/Blank";
import Problem from "@/components/app/Problem/Problem";
import { Empty } from "@/components/app/Page/Page";
import { Months } from "@/components/company/CompanyHome/Cards";
import Chips from "@/components/molecules/Chips/Chips";
import Paged from "@/components/molecules/Paged/Paged";
import { Card, List, part } from "@/components/worker/WorkerEarnings/parts";
import path from "@/components/worker/MissionDetail/MissionDetail.module.css";
import look from "@/components/worker/WorkerEarnings/Extract.module.css";
import useAction from "@/hooks/useAction";
import useExport from "@/hooks/useExport";
import { billSheet, closesIn, currentBill, deadline, fit, hoursText, openBills, readBill, shortName, unitName, whoConfirms, whoPays } from "@/lib/bills";
import { byDebt, canPublish } from "@/lib/blocked";
import { actor, can, costMonths, monthCost, plural, prepaid, seenBills, unitsOf } from "@/lib/company";
import { count, monthKey, monthName, role, shortDate } from "@/lib/missions";
import { notify } from "@/lib/notify";
import { brl } from "@/lib/themes";
import { act } from "@/services/act";
import { withdrawContest } from "@/services/billing";
import BillSheet from "./BillSheet";
import DisputeSheet from "./DisputeSheet";
import Faq from "./Faq";
import Papers from "./Papers";
import PaySheet from "./PaySheet";
import styles from "./CompanyBills.module.css";

const PAGE = 8;
const ALL = "todas";
const KINDS = [[ALL, "Todas"], ["abertas", "Em aberto"], ["pagas", "Pagas"]];
/** all: cuida da empresa toda e pode trocar em Conta. */
const faqOf = (all) => [
  ["Quando a fatura fecha?", "No último dia do mês, com as missões em que você já confirmou as horas."],
  ["E se eu não confirmar as horas a tempo?", "A missão espera. Quando você confirmar, ela entra na próxima fatura."],
  ["Pago por quem faltou?", "Não. A fatura só cobra as horas trabalhadas."],
  ["Como troco entre boleto e Pix?", all ? "Na hora de pagar ou em Conta, na aba Cobrança." : "Na hora de pagar."],
];

const PATH = ["Você publica a missão e escolhe quantas pessoas quer.", "A equipe trabalha e faz o check-out.", "Você confirma as horas de cada pessoa.", "No fim do mês, tudo vira uma fatura só."];

/** O mês de agora: o que já entra na fatura, o que falta conferir e o que está marcado. */
function Current({ list, day, settings }) {
  const { done, booked, sure, check, hours, wait, paid } = currentBill(list, day);
  const sum = Math.max(1, done + booked);
  const rows = [["sure", "Confirmado", sure], ["check", "Falta conferir", check], ["next", "Reservado", booked]];
  return (
    <Card title={monthName(monthKey(day)).split(" ")[0]} className={styles.now} action={wait > 0 && settings.conta !== "desativada" && can(settings, "horas") && <Link href="/empresa/missoes?aba=conferir">Conferir horas</Link>}>
      <div>
        <p className={styles.big}><Counter value={done} /></p>
        <p className={styles.soft}>{settings.encerramentoPedidoEm && !done ? "A última fatura já fechou." : <>{done ? `${hoursText(hours)} de trabalho.` : "Nada trabalhado ainda."} Fecha em {plural(closesIn(day), "dia", "dias")}.</>}</p>
      </div>
      <span className={styles.stack} aria-hidden="true">{rows.map(([id, , v]) => <i key={id} className={styles[id]} style={{ width: `${(v / sum) * 100}%` }} />)}</span>
      <dl className={styles.keys}>{rows.map(([id, name, v]) => <div key={id}><dt><i className={styles[id]} aria-hidden="true" />{name}</dt><dd>{brl(v)}</dd></div>)}</dl>
      {(paid > 0 || (prepaid(settings) && settings.conta !== "desativada")) && <p className={styles.soft}>{paid > 0 ? `Fora desta fatura: ${brl(paid)} já pagos com saldo.` : "As próximas missões usam o saldo e não entram aqui."}</p>}
    </Card>
  );
}

/** Contestações: o que a equipe ainda analisa e o que ela já respondeu. */
const ANSWER = { aceita: "Aceita", negada: "Não aceita" };
function Disputes({ items, off, onNew }) {
  const { run, status, problem } = useAction();
  const drop = async (id) => { if (await run(() => act("withdrawContest", withdrawContest, id))) notify("Contestação retirada."); };
  return (
    <Card title="Contestações">
      {items.length ? (
        <Paged items={items} size={4} label="Páginas de contestações">{(slice) => <ul className={look.cases}>{slice.map((c) => {
          const said = ANSWER[c.situacao];
          return (
            <li key={c.id}>
              <div><strong>{c.motivo}</strong><p>{role(c.item.role).name}, {shortDate(c.item.date)}, {brl(c.item.pay)}. {!said && `Em análise desde ${shortDate(c.data)}.`}</p>
                {said && <p className={styles.answer}><b>{said}{c.credito > 0 && `, ${brl(c.credito)} de crédito`}.</b> {c.resposta}</p>}</div>
              {!said && !off && <button type="button" aria-disabled={status === "loading" || undefined} onClick={() => drop(c.id)}>Retirar</button>}
            </li>
          );
        })}</ul>}</Paged>
      ) : !off && <p>Se uma cobrança vier errada, você diz aqui qual missão e o que aconteceu.</p>}
      <Problem problem={problem} />
      {off ? <p>A conta está desativada. Para contestar um valor, fale com o suporte.</p> : <Button full variant="quiet" onClick={onNew}>Contestar uma cobrança</Button>}
    </Card>
  );
}

export default function Invoices({ list: every, company, day, settings }) {
  const { unidades } = settings;
  const out = useExport();
  // Quem cuida de uma unidade vê as faturas dela, se a empresa separa, e as missões dela.
  const invoices = seenBills(company.invoices, settings);
  const own = unitsOf(settings);
  const billed = new Set(invoices.flatMap((f) => f.items.map((i) => i.mission)).filter(Boolean));
  const list = every.filter((m) => (own.length === unidades.length || own.some((u) => u.id === m.unitId)));
  const contestadas = settings.contestadas.filter((c) => invoices.some((f) => f.id === c.bill));
  const [sheet, setSheet] = useState({ bill: useSearchParams().get("fatura") }); // { bill, pay | dispute | paper }
  const [kind, setKind] = useState(ALL);
  const [year, setYear] = useState(ALL);

  const bills = invoices.map((f) => readBill(f, day));
  const open = openBills(invoices, day);
  const toPay = open.filter((b) => !b.waiting);
  const first = toPay[0] || open[0];
  const owed = open.reduce((t, b) => t + b.total, 0);
  const years = [...new Set(bills.map((b) => b.key.slice(0, 4)))];
  const shown = bills.filter((b) => (kind === ALL || (kind === "pagas") === (b.state === "paga")) && (year === ALL || b.key.startsWith(year)));
  const last = bills.find((b) => b.state === "paga");
  const flags = (b) => contestadas.filter((c) => c.bill === b.id && (c.situacao || "analise") === "analise");
  const chosen = bills.find((b) => b.id === sheet.bill);
  const close = () => setSheet({});
  const sheetOf = (some) => out.save("ponto-uniao-faturas.csv", () => billSheet(some, unidades));
  const place = unitName(unidades);
  const names = whoPays(settings, true);

  return (
    <>
      <div className={styles.screen}>
        <div className={`${styles.top} ${bills.length ? "" : styles.fresh}`}>
          {first ? (
            <section className={styles.hero} aria-label="O que está em aberto">
              <div>
                <h2>{open.length > 1 ? `${open.length} faturas em aberto` : `Fatura de ${shortName(first, unidades)}`}</h2>
                <p className={`${styles.owed} ${styles.number}`} style={fit(owed)}><Counter value={owed} /></p>
                <p className={first.state === "vencida" ? styles.late : ""}>{open.length > 1 && `${first.name.split(" ")[0]}${first.unidade ? `, ${place(first.unidade)}` : ""}: `}{deadline(first)}{!first.waiting && `, em ${shortDate(first.due)}`}</p>
                {settings.conta === "bloqueada" && <p>{!byDebt(settings) ? "Pagar não libera a conta. Quem bloqueou foi a nossa equipe." : first.waiting ? `A conta volta quando ${whoConfirms(first)} confirmar.` : "Pague para voltar a publicar."}</p>}
              </div>
              <BrandMark state="empty" />
              <div className={styles.acts}>
                <Button onClick={() => setSheet({ bill: first.id, pay: true })}>{first.waiting ? "Ver o pagamento" : open.length > 1 ? `Pagar a de ${shortName(first, unidades)}` : "Pagar"}</Button>
                <button type="button" onClick={() => setSheet({ bill: first.id })}>Ver detalhes</button>
              </div>
            </section>
          ) : last ? (
            <section className={styles.hero}>
              <div><h2>Tudo pago</h2><p className={styles.owed}>Nada em aberto.</p><p>A última, de {shortName(last, unidades)}, foi paga em {shortDate(last.paidOn)}.</p></div>
              <BrandMark state="join" />
              <div className={styles.acts}><Button onClick={() => setSheet({ bill: last.id, paper: "recibo" })}>Ver comprovante</Button></div>
            </section>
          ) : company.invoices.length ? (
            <Blank title="As faturas são da empresa inteira." text={`Você cuida de uma unidade só. ${names ? `Quem vê e paga: ${names}.` : "Quem vê e paga é o Responsável pela conta."}`} />
          ) : (
            <Blank title="Sua primeira fatura fecha no fim do mês." text={list.length ? "Ela junta as missões em que você confirmar as horas. Até lá, acompanhe o valor aqui." : "Ela junta as horas trabalhadas nas suas missões. Sem missão, não há cobrança."}>
              {list.length || !canPublish(settings) ? <Button as={Link} href="/empresa/missoes">Ver missões</Button> : <Button as={Link} href="/empresa/nova">Publicar missão</Button>}
            </Blank>
          )}
          <Current list={list.filter((m) => !billed.has(m.id))} day={day} settings={settings} />
          {bills.length > 0 && <div className={styles.chart}><Months months={costMonths(invoices, day, monthCost(list, day).done)} /></div>}
        </div>

        <div className={bills.length ? look.screen : styles.alone}>
          {bills.length > 0 && (
            <section className={look.main}>
              <div className={styles.bar}><h2>Histórico</h2>{shown.length > 0 && <button type="button" onClick={() => sheetOf(shown)}><Icon name="download" />Planilha</button>}</div>
              {!chosen && <Problem problem={out.problem} onRetry={() => sheetOf(shown)} />}
              <div className={styles.filters}>
                <Chips label="Situação" options={KINDS} value={kind} onChange={setKind} />
                {years.length > 1 && <Select label="Ano" options={[[ALL, "Todos os anos"], ...years.map((y) => [y, y])]} value={year} onChange={setYear} />}
              </div>
              {shown.length ? (
                <Paged items={shown} size={PAGE} label="Páginas de faturas" reset={`${kind}${year}`}>{(slice, page) => (
                  <List key={page} className={styles.rows}>{slice.map((b) => (
                    <li key={b.id}><button type="button" onClick={() => setSheet({ bill: b.id })}>
                      <span className={part.art}><BrandMark state={b.state === "paga" ? "join" : "empty"} /></span>
                      <span className={part.name}><strong>{years.length > 1 ? b.name : b.name.split(" ")[0]}{b.unidade && `, ${place(b.unidade)}`}</strong><span>{count(b.missions)}, {hoursText(b.hours)}{flags(b).length > 0 && ". Valor em análise"}</span><span className={`${styles.state} ${styles[b.state]}`}>{deadline(b)}</span></span>
                      <b>{brl(b.total)}</b><Icon name="next" size={18} />
                    </button></li>
                  ))}</List>
                )}</Paged>
              ) : <Empty action={<button type="button" className={look.link} onClick={() => { setKind(ALL); setYear(ALL); }}>Ver todas</button>}>{kind === "abertas" ? "Nenhuma fatura em aberto." : "Nenhuma fatura assim por enquanto."}</Empty>}
            </section>
          )}
          <aside className={`${look.side} ${bills.length ? "" : styles.pair}`}>
            {!bills.length ? <Card title="Do trabalho à fatura"><ol className={path.steps}>{PATH.map((t) => <li key={t}>{t}</li>)}</ol></Card> : <Disputes items={contestadas} off={settings.conta === "desativada"} onNew={() => setSheet({ bill: (first || bills[0]).id, dispute: true })} />}
            <Faq items={faqOf(!actor(settings).unidade)} />
          </aside>
        </div>
      </div>

      {chosen && (sheet.pay ? <PaySheet bill={chosen} settings={settings} onReceipt={() => setSheet({ bill: chosen.id, paper: "recibo" })} onClose={close} />
        : sheet.dispute ? <DisputeSheet bills={bills} bill={chosen} units={unidades} onClose={close} />
          : sheet.paper ? <Papers kind={sheet.paper} bill={chosen} day={day} settings={settings} onClose={close} />
            : <BillSheet bill={chosen} settings={settings} flags={flags(chosen)} onDo={(what) => setSheet({ bill: chosen.id, ...what })} problem={out.problem} onExport={() => sheetOf([chosen])} onClose={close} />)}
    </>
  );
}
