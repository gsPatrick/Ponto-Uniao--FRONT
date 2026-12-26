"use client";
/** Pontuação e conquistas. Os três pesos andam juntos: o que um ganha sai dos outros, e a soma é sempre 100. */
import { Fragment } from "react";
import { Amount, SaveBar, Setting } from "@/components/admin/Kit";
import kit from "@/components/admin/Kit/Adjust.module.css";
import useRuleDraft from "@/hooks/useRuleDraft";
import { spread } from "@/lib/admin/weights";
import RuleCards from "./RuleCards";
import styles from "./System.module.css";

const PARTS = [["WEIGHT_RATING", "Nota das lojas"], ["WEIGHT_PRESENCE", "Presença"], ["WEIGHT_DONE", "Experiência"]], IDS = PARTS.map(([id]) => id);
export default function Score() {
  const draft = useRuleDraft("pontuacao"), now = IDS.map(draft.value), was = IDS.some((id) => draft.was(id) !== undefined);
  const put = (i, v) => draft.setAll(Object.fromEntries(spread(now, i, v).map((n, k) => [IDS[k], n])));
  const weights = (
    <Setting wide name="De onde vêm os 100 pontos" text="Aumente um, e os outros diminuem sozinhos." example={`Quem tem a melhor nota ganha ${now[0]} pontos. Quem nunca falta, ${now[1]}. Quem já fez muitas missões, ${now[2]}.`}
      was={was ? IDS.map((id) => draft.saved[id]).join(", ") : undefined} onUndo={() => draft.setAll(Object.fromEntries(IDS.map((id) => [id, draft.saved[id]])))}>
      <div className={styles.weights}>
        <div className={styles.stack} aria-hidden="true">{PARTS.map(([id], i) => <i key={id} style={{ flexGrow: now[i] }} />)}</div>
        {PARTS.map(([id, name], i) => <Fragment key={id}><span className={styles.part}><i aria-hidden="true" />{name}</span><Amount label={name} value={now[i]} unit="pontos" min={0} max={100} step={5} onChange={(v) => put(i, v)} /></Fragment>)}
      </div>
    </Setting>
  );
  return <div className={kit.topic}><RuleCards topic="pontuacao" draft={draft} own={{ WEIGHT_RATING: weights }} /><SaveBar {...draft.bar} /></div>;
}
