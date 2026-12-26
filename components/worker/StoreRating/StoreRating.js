"use client";
/** A nota que a pessoa dá para a loja. Serve no Início, logo depois da missão, e no detalhe, para quem deixou para depois. */
import Problem from "@/components/app/Problem/Problem";
import Review from "@/components/molecules/Review/Review";
import useAction from "@/hooks/useAction";
import { notify } from "@/lib/notify";
import { act } from "@/services/act";
import { rateStore } from "@/services/missions";
import styles from "./StoreRating.module.css";

const IDEAS = ["Fui bem recebido.", "Tudo organizado.", "Demorou para começar."];

/** later: mostra "Agora não", que tira a missão da frente sem nota. */
export default function StoreRating({ mission, me, later = false }) {
  const { run, problem } = useAction();
  if (me.storeRating > 0) return (
    <p className={styles.given}><strong>Sua nota para a loja: {me.storeRating} de 5.</strong>{me.storeText && ` ${me.storeText}`}</p>
  );
  const send = async (stars, text) => { if (await run(() => act("rateStore", rateStore, mission.id, stars, text)) && stars) notify("Avaliação enviada. Obrigado!"); };
  return (
    <>
      <Review label={later ? <span className={styles.ask}>Como foi trabalhar nessa loja?</span> : <span className="sr-only">Sua nota para a loja</span>} ideas={IDEAS} onSend={send} onSkip={later ? () => send(0) : undefined} />
      <Problem problem={problem} />
    </>
  );
}
