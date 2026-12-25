"use client";
/**
 * SiteShift: a semana de uma loja antes e depois das duas folgas.
 *
 * Conta:     4 pessoas. No 6x1 são 24 lugares ocupados; no 5x2, 20. Sobram 4.
 * Driver:    ao chegar, a semana passa de 6x1 para 5x2 e quatro pontos saem.
 *            Tocar em um lugar aberto publica uma missão ali.
 * Regra:     o texto fala de reforço no movimento, nunca de trocar a equipe.
 * Mobile:    texto, semana e botão, nessa ordem
 */
import { useEffect, useRef, useState } from "react";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import Segmented from "@/components/molecules/Segmented/Segmented";
import useReveal from "@/hooks/useReveal";
import styles from "./SiteShift.module.css";

const DAYS = [["Seg", 3, 0], ["Ter", 3, 0], ["Qua", 3, 0], ["Qui", 3, 0], ["Sex", 4, 1], ["Sáb", 4, 2], ["Dom", 4, 1]];
const FULL = { Seg: "segunda", Ter: "terça", Qua: "quarta", Qui: "quinta", Sex: "sexta", "Sáb": "sábado", Dom: "domingo" };
/** Os lugares que a segunda folga deixa abertos, sempre no alto da coluna. */
const OPEN = DAYS.flatMap(([day, places, open]) => Array.from({ length: open }, (_, i) => `${day}-${places - open + i}`));
const MODES = [{ id: "antes", name: "Com 6x1" }, { id: "agora", name: "Com 5x2" }];
const EACH = 260;
const SOURCE = "https://www12.senado.leg.br/noticias/materias/2026/12/14/semana-de-42-horas-e-dois-dias-de-folga-comeca-a-valer-nesta-quarta-feira";

export default function SiteShift() {
  const [section, seen] = useReveal("0px 0px -40% 0px");
  const [mode, setMode] = useState("agora");
  const [filled, setFilled] = useState([]);
  const box = useRef(null);
  const timers = useRef([]);
  const clear = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  useEffect(() => clear, []);

  const now = seen && mode === "agora";
  const left = OPEN.filter((id) => !filled.includes(id));
  const done = now && !left.length;

  const change = (id) => { clear(); setFilled([]); setMode(id); };
  const toggle = (id) => { clear(); setFilled((f) => (f.includes(id) ? f.filter((x) => x !== id) : [...f, id])); };
  // O botão troca quando a semana fecha; o foco do teclado fica na seção.
  const publish = () => {
    clear();
    box.current.focus({ preventScroll: true });
    left.forEach((id, i) => timers.current.push(setTimeout(() => setFilled((f) => (f.includes(id) ? f : [...f, id])), i * EACH)));
  };

  const status = !now ? "Uma folga cada. Semana completa."
    : done ? "Reforço combinado."
    : `${left.length} ${left.length === 1 ? "lugar aberto" : "lugares abertos"} no pico`;

  return (
    <section ref={section} id="escala" className={`${styles.section} ${seen ? "" : styles.wait}`}>
      <div className={styles.copy}>
        <h2 className={styles.title}><span>A escala 5x2 chegou.</span> <span>Sua loja está preparada?</span></h2>
        <p className={styles.text}>Agora são duas folgas por semana e até 42 horas de trabalho para quem tem carteira assinada. Quando o movimento aumentar, publique uma missão e receba reforço.</p>
        <p className={styles.note}>Regra geral desde 16 de dezembro de 2026, com exceções. O limite cai para 40 horas em dezembro de 2027. <a href={SOURCE} target="_blank" rel="noopener">Ler no Senado<span className="sr-only"> (abre em outra aba)</span></a></p>
      </div>

      <div ref={box} tabIndex={-1} className={`${styles.demo} ${done ? styles.done : ""}`} role="group" aria-label="Exemplo da semana de uma loja">
        <div className={styles.top}>
          <div className={styles.picker}><Segmented label="Escala" options={MODES} value={mode} onChange={change} /></div>
          <ul className={styles.legend}>
            <li>Equipe da loja</li>
            <li className={styles.mission}>Missão publicada</li>
          </ul>
        </div>
        <ol className={styles.week}>
          {DAYS.map(([day, places], d) => (
            <li key={day} className={styles.day} style={{ "--d": d }}>
              <span className={styles.places}>
                {Array.from({ length: places }, (_, p) => {
                  const id = `${day}-${p}`;
                  if (!now || !OPEN.includes(id)) return <span key={id} className={styles.place}><BrandMark /></span>;
                  const on = filled.includes(id);
                  return (
                    <button key={id} type="button" className={`${styles.place} ${styles.open} ${on ? styles.on : ""}`} style={{ "--i": OPEN.indexOf(id) }}
                      aria-pressed={on} aria-label={`Publicar missão para ${FULL[day]}`} onClick={() => toggle(id)}>
                      <BrandMark state={on ? "join" : "empty"} />
                    </button>
                  );
                })}
              </span>
              <span className={styles.name}>{day}</span>
            </li>
          ))}
        </ol>
        <div className={styles.foot}>
          <p className={styles.status} aria-live="polite"><span key={status}>{status}</span></p>
          {!now ? <Button onClick={() => change("agora")}>Ver com 5x2</Button>
            : done ? <Button href="/entrar?etapa=cadastro&tipo=empresa">Cadastrar minha empresa</Button>
            : <Button onClick={publish}>{left.length === 1 ? "Publicar 1 missão" : `Publicar ${left.length} missões`}</Button>}
        </div>
        <p className={styles.note}>Exemplo com quatro pessoas na equipe. A missão é um reforço: ela não substitui quem trabalha na loja.</p>
      </div>
    </section>
  );
}
