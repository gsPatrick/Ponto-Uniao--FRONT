/** O fim da missão em números: entrada, saída, tempo que conta e valor. Usa a cor do texto, então serve em qualquer fundo. */
import { agreed, hourText, shortDate, spanText, toHours, workedHours } from "@/lib/missions";
import { brl } from "@/lib/themes";
import { earned } from "@/lib/worker";
import { hourAt } from "@/components/worker/WorkerMission/say";
import styles from "./MissionReceipt.module.css";

/** Horário acertado depois de um problema, se houve; senão, o que o check-in e o check-out registraram. */
function timesOf(me) {
  const { issue } = me;
  if (issue) {
    const { decisao } = issue;
    if (decisao?.from) return [decisao.from, decisao.to].map((v) => hourText(toHours(v)));
    const last = decisao ? (decisao.resultado === "loja" && issue.offer) || issue : issue.stage === "outro" ? issue.offer : issue; // "outro" que terminou: a pessoa aceitou o da loja
    return [last.from || issue.from, last.to].map((v) => hourText(toHours(v)));
  }
  return [me.in, me.out].map((h) => (h == null ? "" : hourAt(h)));
}

const DECIDED = { pessoa: "Valeu o horário que você informou.", loja: "Valeu o horário da loja.", outro: "Valeu outro horário, conferido pela equipe." };
/** Em que ponto está o dinheiro. pix vem de pixOf. */
function moneyText(me, { paidOn, sending, early, held, back } = {}) {
  if (sending) return `O Pix de ${shortDate(paidOn)} está aguardando o envio.`;
  if (back) return `Uma parte do Pix de ${shortDate(paidOn)} voltou: ${brl(back)} estão no seu saldo e vão no próximo.`;
  if (paidOn) return early ? `Você recebeu antes, em ${shortDate(paidOn)}.` : `Você recebeu no Pix de ${shortDate(paidOn)}.`;
  if (held) return "Este valor está em análise e ainda não entra no Pix. O motivo está em Ganhos.";
  return me.hoursOk ? "A loja já confirmou. O valor entra no próximo Pix." : "A loja ainda vai confirmar este horário.";
}

export default function MissionReceipt({ mission: m, me, pix }) {
  const decisao = me.issue?.decisao;
  const value = earned(m, me);
  const hours = me.value == null ? workedHours(m, me) : value / m.rate;
  const [from, to] = timesOf(me);
  const all = agreed(m, me);
  const less = Math.round((all - hours) * 60) > 0;
  return (
    <div className={styles.root}>
      <dl>
        {from && <div><dt>Entrada</dt><dd>{from}</dd></div>}
        {to && <div><dt>Saída</dt><dd>{to}</dd></div>}
        <div><dt>Tempo que conta</dt><dd>{hours > 0 ? spanText(hours) : "0 min"}</dd></div>
        <div><dt>{me.hoursOk ? "Valor confirmado" : "Valor"}</dt><dd className={styles.value}>{brl(value)}</dd></div>
      </dl>
      {less && <p>O combinado era {spanText(all)}, {brl(all * m.rate)}. O valor segue os minutos trabalhados.</p>}
      {me.byStore && <p>A loja registrou o horário para você.</p>}
      {decisao && <p><strong>A equipe revisou.</strong> {DECIDED[decisao.resultado]} {decisao.motivo}</p>}
      <p>{decisao && !pix?.paidOn && !pix?.held ? "O valor entra no próximo Pix." : moneyText(me, pix)}</p>
    </div>
  );
}
