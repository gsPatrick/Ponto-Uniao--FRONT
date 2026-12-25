"use client";
/**
 * Review: estrelas e comentário, sempre juntos. É a única forma de avaliar no sistema.
 * Nota de 1 a 3 pede o motivo; de 4 a 5, o comentário é livre.
 * ideas: frases prontas que entram e saem do texto com um toque.
 */
import { useId, useState } from "react";
import Button from "@/components/atoms/Button/Button";
import Rating from "@/components/molecules/Rating/Rating";
import styles from "./Review.module.css";

const LOW = 3;
const MIN = 5;
export default function Review({ label, ideas = [], initial = 0, text = "", send = "Enviar avaliação", onSend, onSkip }) {
  const id = useId();
  const [stars, setStars] = useState(initial);
  const [words, setWords] = useState(text);
  const [tried, setTried] = useState(false);
  const clean = words.trim();
  const none = tried && !stars;
  const why = stars > 0 && stars <= LOW;
  const short = why && clean.length < MIN;
  const toggle = (idea) => setWords(words.includes(idea) ? words.replace(idea, "").replace(/\s+/g, " ").trim() : `${clean} ${idea}`.trim());
  return (
    <form className={styles.root} onSubmit={(e) => { e.preventDefault(); setTried(true); if (stars && !short) onSend(stars, clean); }}>
      <div><Rating label={label} initial={initial} onChange={setStars} />{none && <p role="alert" className={styles.miss}>Escolha de 1 a 5 estrelas para enviar.</p>}</div>
      <div className={styles.field}>
        <label htmlFor={id}>{why ? "O que aconteceu?" : "Comentário"}</label>
        <textarea id={id} rows={2} maxLength={300} value={words} placeholder={why ? "Conte o que pode melhorar." : "Conte como foi."} aria-invalid={tried && short} aria-describedby={tried && short ? `${id}e` : undefined} onChange={(e) => setWords(e.target.value)} />
        {tried && short && <p id={`${id}e`} role="alert">Com 3 estrelas ou menos, conte o motivo.</p>}
        {ideas.length > 0 && <div className={styles.ideas} role="group" aria-label="Frases prontas">{ideas.map((i) => <button key={i} type="button" aria-pressed={words.includes(i)} onClick={() => toggle(i)}>{i.replace(".", "")}</button>)}</div>}
      </div>
      <div className={styles.end}>
        <Button variant="secondary" type="submit" full>{send}</Button>
        {onSkip && <button type="button" className={styles.skip} onClick={onSkip}>Agora não</button>}
      </div>
    </form>
  );
}
