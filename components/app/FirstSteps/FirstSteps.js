/** O caminho inteiro em quatro passos: aparece enquanto não há histórico. Sem `steps`, é o do autônomo até o Pix. */
import { useRules } from "@/services/rules";
import styles from "./FirstSteps.module.css";

const DAYS = ["no domingo", "na segunda", "na terça", "na quarta", "na quinta", "na sexta", "no sábado"];
const first = ({ CONFIRM_FROM, CONFIRM_UNTIL, PAYOUT_DAY }) => [["Reserve", "Escolha a missão e arraste para garantir o lugar."], ["Confirme", `Entre ${CONFIRM_FROM} e ${CONFIRM_UNTIL} horas antes, diga à loja que você vai.`], ["Trabalhe", "Faça check-in ao chegar e check-out ao sair."], ["Receba", `A loja confirma as horas e o Pix sai ${DAYS[PAYOUT_DAY]}.`]];
/** at: quantas etapas já passaram. steps: [[nome, texto]] */
export default function FirstSteps({ at = 0, title = "Até o seu primeiro Pix", steps }) {
  const { values } = useRules();
  return (
    <section className={styles.root}>
      <h2>{title}</h2>
      <ol style={{ "--at": at }}>
        {(steps ?? first(values)).map(([name, text], i) => <li key={name} className={i === at ? styles.now : i < at ? styles.done : ""} aria-current={i === at ? "step" : undefined}><i aria-hidden="true" /><div><strong>{name}</strong><p>{text}</p></div></li>)}
      </ol>
    </section>
  );
}
