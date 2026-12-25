"use client";
/**
 * SiteHero: uma fila de lugares, e só um está vazio.
 *
 * Camadas:   cor (0) · onda laranja (1) · texto e lugares (2)
 * Driver:    ao abrir, os pontos caem um a um. Depois, o toque no último U.
 * Estados:   livre → ocupado (a onda nasce no U tocado e todos comemoram)
 * Mobile:    três lugares em vez de cinco, para o toque continuar grande
 */
import { useRef, useState } from "react";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import useInstall from "@/hooks/useInstall";
import styles from "./SiteHero.module.css";

const TAKEN = 4;

function Place({ index, free }) {
  return (
    <svg viewBox="4 -2 56 62" className={styles.place} style={{ "--i": index }} aria-hidden="true">
      <path className={styles.cup} d="M14 24v10a18 18 0 0 0 36 0V24" />
      {free && <circle className={styles.target} cx="32" cy="18" r="9" />}
      <circle className={free ? styles.mine : styles.dot} cx="32" cy="18" r="9" />
    </svg>
  );
}

export default function SiteHero() {
  const [joined, setJoined] = useState(false);
  const [origin, setOrigin] = useState({});
  const stage = useRef(null);
  const { status, start } = useInstall();

  const toggle = (e) => {
    const box = stage.current.getBoundingClientRect();
    const b = e.currentTarget.getBoundingClientRect();
    setOrigin({ "--cx": `${b.left + b.width / 2 - box.left}px`, "--cy": `${b.top + b.height * 0.32 - box.top}px` });
    setJoined(!joined);
  };

  return (
    <section ref={stage} className={`${styles.hero} ${joined ? styles.joined : ""}`} style={origin}>
      <div className={styles.wave} aria-hidden="true" />
      <div className={styles.copy}>
        <h1 className={styles.title} aria-live="polite">
          {(joined ? ["Pronto.", "Esse lugar é seu."] : ["Escolha uma missão.", "Ocupe o seu lugar."]).map((line, i) => (
            <span key={line} className={styles.line}><span style={{ "--i": i }}>{line} </span></span>
          ))}
        </h1>
        <div className={styles.side}>
          <p className={styles.text}>Lojas perto de você precisam de gente. Você vê a função, o horário e o valor, e decide se vai.</p>
          <div className={styles.actions}>
            <Button href="/entrar?etapa=cadastro">Quero trabalhar</Button>
            <Button variant="quiet" className={styles.quiet} href="/entrar?etapa=cadastro&tipo=empresa">Sou empresa</Button>
            <Button className={styles.app} status={status} doneLabel="Instalado" onClick={start}><Icon name="download" />Baixar o aplicativo</Button>
          </div>
        </div>
      </div>
      <div className={styles.row}>
        {Array.from({ length: TAKEN }, (_, i) => <Place key={i} index={i} />)}
        <button type="button" className={styles.free} onClick={toggle} aria-pressed={joined} aria-label="Toque aqui para ocupar o lugar livre">
          <span className={styles.hint} aria-hidden="true">Toque aqui</span>
          <Place index={TAKEN} free />
        </button>
      </div>
    </section>
  );
}
