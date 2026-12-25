"use client";
import { useState } from "react";
import Button from "@/components/atoms/Button/Button";
import Segmented from "@/components/molecules/Segmented/Segmented";
import styles from "./MotionSection.module.css";

const LANES = [
  { id: "mola", name: "Mola", use: "Algo chegou ao lugar: reservar, escolher, confirmar.", easing: "var(--mola)", time: "var(--tempo-mola)" },
  { id: "entrada", name: "Entrada", use: "Algo aparece: painel, aviso, lista.", easing: "var(--ease-saida)", time: "var(--tempo-entrada)" },
  { id: "toque", name: "Toque", use: "Resposta do dedo: apertar um botão.", easing: "var(--ease-saida)", time: "var(--tempo-toque)" },
];
const SPEEDS = [{ id: "1", name: "Normal" }, { id: "6", name: "Câmera lenta" }];

export default function MotionSection() {
  const [end, setEnd] = useState(false);
  const [slow, setSlow] = useState("1");
  return (
    <section className={styles.section}>
      <div className={styles.head}>
        <h2 className={styles.heading}>Movimento</h2>
        <p className={styles.lead}>Nada se mexe sozinho. O movimento responde a uma ação e mostra o que mudou.</p>
      </div>
      <div className={styles.lanes} style={{ "--slow": slow }}>
        {LANES.map((l) => (
          <div key={l.id} className={styles.lane}>
            <div className={styles.info}><h3>{l.name}</h3><p>{l.use}</p></div>
            <div className={styles.track}>
              <span className={`${styles.runner} ${end ? styles.end : ""}`}
                style={{ transitionTimingFunction: l.easing, transitionDuration: `calc(${l.time} * var(--slow))` }}><i /></span>
              <span className={styles.cup} aria-hidden="true" />
            </div>
          </div>
        ))}
      </div>
      <div className={styles.controls}>
        <Button onClick={() => setEnd((v) => !v)}>{end ? "Trazer de volta" : "Soltar os pontos"}</Button>
        <Segmented label="Velocidade" options={SPEEDS} value={slow} onChange={setSlow} />
      </div>
      <ul className={styles.rules}>
        <li><strong>Curto.</strong> Resposta ao toque em 140 ms. O movimento mais longo fica abaixo de um segundo.</li>
        <li><strong>Sem esperar.</strong> Dá para interromper no meio; o movimento segue de onde está.</li>
        <li><strong>Com medida.</strong> O que se repete muito no dia mexe pouco. A comemoração fica para reservar e receber.</li>
        <li><strong>Opcional.</strong> Quem reduz movimento no aparelho vê a mudança direta, sem perder informação.</li>
      </ul>
    </section>
  );
}
