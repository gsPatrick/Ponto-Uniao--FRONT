"use client";
/**
 * SiteSteps: a rolagem leva o ponto da missão até o pagamento.
 *
 * Ancoragem: o palco fica preso (sticky) enquanto a seção passa por trás.
 *            Nenhum ancestral pode ter overflow: hidden, senão ele solta.
 * Driver:    progresso da rolagem, 0 a 1. A cada quarto, uma etapa.
 * Camadas:   caminho (0) · U (1) · ponto (2)
 * Mobile:    desenho em cima, etapas embaixo, na mesma tela
 */
import { useEffect, useRef, useState } from "react";
import { useLive } from "@/lib/regras-agora";
import styles from "./SiteSteps.module.css";

const STEPS = [
  { title: "A loja publica", text: "Função, horário e valor já aparecem na missão." },
  { title: "Você reserva", text: "Compara a distância, o horário e o valor. Só aceita o que quiser." },
  { title: "Você faz o check-in", text: "Ao chegar, lê o QR Code da loja e começa." },
  { title: "Você recebe", text: "A loja confirma as horas e o Pix cai no repasse da semana.", early: true },
];
const LAST = STEPS.length - 1;
const HEADER = 76;

// Curva do caminho: sobe, passa por cima e desce reto no U.
const P = [[12, 78], [12, 8], [86, -16], [86, 44]];
const PATH = `M${P[0]} C${P[1]} ${P[2]} ${P[3]}`;
const at = (t, k) => {
  const u = 1 - t;
  return u * u * u * P[0][k] + 3 * u * u * t * P[1][k] + 3 * u * t * t * P[2][k] + t * t * t * P[3][k];
};

export default function SiteSteps() {
  const fee = useLive().ADVANCE_FEE;
  const section = useRef(null);
  const dot = useRef(null);
  const trail = useRef(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    let frame = 0;
    const draw = () => {
      frame = 0;
      const box = section.current.getBoundingClientRect();
      const range = box.height - (window.innerHeight - HEADER);
      const p = Math.min(Math.max((HEADER - box.top) / range, 0), 1);
      // O ponto chega ao U quando a última etapa começa.
      const t = Math.min((p * STEPS.length) / LAST, 1);
      dot.current.style.transform = `translate(${at(t, 0)}px, ${at(t, 1)}px)`;
      trail.current.style.strokeDashoffset = 1 - t;
      setActive(Math.min(Math.floor(p * STEPS.length + 0.001), LAST));
    };
    const ask = () => { if (!frame) frame = requestAnimationFrame(draw); };
    draw();
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", ask);
      window.removeEventListener("resize", ask);
    };
  }, []);

  const goTo = (i) => {
    const box = section.current.getBoundingClientRect();
    const range = box.height - (window.innerHeight - HEADER);
    window.scrollTo({ top: window.scrollY + box.top - HEADER + range * (i / STEPS.length + 0.02) });
  };

  return (
    <section ref={section} id="como-funciona" className={styles.section}>
      <div className={styles.stage}>
        <h2 className={styles.title}>Da missão ao Pix.</h2>
        <svg viewBox="0 0 114 92" className={`${styles.scene} ${active === LAST ? styles.joined : ""}`} aria-hidden="true">
          <path className={styles.path} d={PATH} />
          <path ref={trail} className={styles.trail} d={PATH} pathLength="1" />
          <path className={styles.cup} d="M68 50v10a18 18 0 0 0 36 0V50" />
          <g ref={dot} style={{ transform: `translate(${P[0][0]}px, ${P[0][1]}px)` }}>
            <circle key={active} className={styles.dot} r="9" />
          </g>
        </svg>
        <ol className={styles.steps}>
          {STEPS.map((s, i) => (
            <li key={s.title} className={`${styles.step} ${i === active ? styles.active : ""}`}>
              <h3><button type="button" className={styles.name} aria-current={i === active ? "step" : undefined} onClick={() => goTo(i)}>{s.title}</button></h3>
              <div className={styles.fold}><p>{s.text}{s.early && ` Se preferir, antecipe${fee ? ", com uma taxa" : ""}.`}</p></div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
