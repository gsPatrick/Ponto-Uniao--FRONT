"use client";
/**
 * SiteWorker: a pessoa monta a semana dela.
 *
 * Driver:    arrastar o ponto reserva a missão do cartão
 * Resposta:  o ponto cai no dia da missão, o total corre e entra outro cartão
 * Estados:   escolhendo → reservada (pausa curta) → próxima → semana montada
 * Mobile:    texto, cartão e semana, nessa ordem, para o dedo ver o resultado
 */
import { useEffect, useRef, useState } from "react";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import Counter from "@/components/atoms/Counter/Counter";
import MissionCard from "@/components/molecules/MissionCard/MissionCard";
import SlideToReserve from "@/components/molecules/SlideToReserve/SlideToReserve";
import useReveal from "@/hooks/useReveal";
import { useLive } from "@/lib/regras-agora";
import { examples } from "@/lib/siteRules";
import { SITE } from "@/lib/siteTexts";
import styles from "./SiteWorker.module.css";

const DAYS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
const PAUSE = 1500;

const { trabalhar: t, botoes } = SITE;

/** Função ligada ou desligada com a página aberta: o exemplo recomeça. */
export default function SiteWorker() {
  const missions = examples(useLive());
  return <Week key={missions.map((m) => m.id).join()} missions={missions} />;
}

function Week({ missions }) {
  const [section, seen] = useReveal();
  const [taken, setTaken] = useState([]);
  const [current, setCurrent] = useState(0);
  const [round, setRound] = useState(0);
  const demo = useRef(null);
  const timer = useRef();
  useEffect(() => () => clearTimeout(timer.current), []);

  const finished = current === null;
  const reserved = taken.includes(current);
  const total = taken.reduce((sum, i) => sum + missions[i].pay, 0);
  const free = missions.map((_, i) => i).filter((i) => !taken.includes(i));

  const reserve = () => {
    const now = [...taken, current];
    setTaken(now);
    timer.current = setTimeout(() => {
      // Quem usa teclado continua no mesmo ponto da página quando o cartão troca.
      if (demo.current?.contains(document.activeElement)) demo.current.focus({ preventScroll: true });
      const next = missions.findIndex((_, i) => !now.includes(i));
      setCurrent(next === -1 ? null : next);
    }, PAUSE);
  };
  const other = () => setCurrent(free[(free.indexOf(current) + 1) % free.length]);
  const restart = () => {
    setTaken([]);
    setCurrent(0);
    setRound(round + 1);
    demo.current.focus({ preventScroll: true });
  };

  return (
    <section ref={section} id="trabalhar" className={`${styles.section} ${seen ? "" : styles.wait}`}>
      <div className={styles.copy}>
        <h2 className={styles.title}>{t.titulo}</h2>
        <p className={styles.text}>{t.texto}</p>
      </div>

      <div ref={demo} tabIndex={-1} className={styles.demo} role="group" aria-label="Exemplo de reserva">
        {finished ? (
          <div className={styles.end}>
            <span className={styles.endMark}><BrandMark state="join" /></span>
            <p className={styles.endTitle}>{t.pronto}</p>
            <Button href="/entrar?etapa=cadastro">{botoes.autonomo}</Button>
            <button type="button" className={styles.link} onClick={restart}>Começar de novo</button>
          </div>
        ) : (
          <div key={`${round}-${current}`} className={styles.pick}>
            <MissionCard mission={missions[current]} status={reserved ? "Reservada para você" : null} />
            <SlideToReserve onComplete={reserve} />
            <button type="button" className={styles.link} onClick={other}
              style={{ visibility: reserved || free.length < 2 ? "hidden" : "visible" }}>Ver outra missão</button>
          </div>
        )}
      </div>

      <div className={styles.week}>
        <ol className={styles.days}>
          {DAYS.map((name, d) => {
            const on = taken.some((i) => missions[i].day === d);
            const next = !finished && !on && missions[current].day === d;
            return (
              <li key={name} className={`${styles.day} ${on ? styles.on : ""} ${next ? styles.next : ""}`} style={{ "--i": d }}>
                <BrandMark key={String(on)} state={on ? "join" : "empty"} />
                <span>{name}{on && <span className="sr-only">, reservado</span>}</span>
              </li>
            );
          })}
        </ol>
        <p className={styles.total} aria-live="polite"><span>Sua semana</span><strong><Counter value={total} /></strong></p>
        <p className={styles.note}>{t.nota}</p>
      </div>
    </section>
  );
}
