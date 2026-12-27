"use client";
/**
 * SiteInstall: como instalar, em um filme curto para cada aparelho.
 *
 * Lugar:     logo depois do aplicativo, para quem parou no meio.
 * Imagem:    a tela do aparelho de quem assiste. O ponto laranja é o dedo: vai até
 *            o botão, toca, e a tela seguinte abre.
 * Driver:    o tempo. O filme anda sozinho enquanto está à vista. Cada passo da lista
 *            é um capítulo: tocar nele leva o filme até lá e para.
 * Estados:   tocando → parado → no fim. Com menos movimento, não anda sozinho.
 * Mobile:    título, aparelho e os passos logo abaixo.
 */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import Segmented from "@/components/molecules/Segmented/Segmented";
import useInstall from "@/hooks/useInstall";
import useReducedMotion from "@/hooks/useReducedMotion";
import useReveal from "@/hooks/useReveal";
import { SITE } from "@/lib/siteTexts";
import Screen from "./Screen";
import styles from "./SiteInstall.module.css";

const { comoInstalar: t, botoes } = SITE;
const TABS = Object.entries(t.abas).map(([id, name]) => ({ id, name }));
const useLayout = typeof window === "undefined" ? useEffect : useLayoutEffect;

export default function SiteInstall() {
  const [section, seen] = useReveal();
  const { device, status, start } = useInstall();
  const still = useReducedMotion();
  const [id, setId] = useState("android");
  const [step, setStep] = useState(0);
  const [on, setOn] = useState(true);
  const [near, setNear] = useState(false);
  const [at, setAt] = useState({ x: 50, y: 50 });
  const film = useRef(null);
  const steps = t[id], over = step === steps.length, playing = on && near && !still && !over;

  // Abre no filme do aparelho em uso. Dentro de outro aplicativo, quem diz é o próprio aparelho.
  useEffect(() => { if (device) setId(device === "computador" ? "computador" : device === "ios" || /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent) ? "ios" : "android"); }, [device]);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { threshold: 0.35 });
    io.observe(film.current);
    return () => io.disconnect();
  }, []);
  // Onde o dedo toca: o botão deste passo. Se ele tem nome, toca no canto, para o nome continuar à vista. Não conta o movimento da tela que está abrindo.
  useLayout(() => {
    const screen = film.current.querySelector("[data-screen]"), target = screen?.querySelector(`[data-tap="${step}"]`);
    if (!target) return;
    const find = () => {
      const named = Boolean(target.textContent); let x = target.offsetWidth * (named ? 0.9 : 0.5), y = target.offsetHeight * (named ? 0.85 : 0.5);
      for (let e = target; e && e !== screen; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; }
      setAt({ x: (x / screen.clientWidth) * 100, y: (y / screen.clientHeight) * 100 });
    };
    find();
    const ro = new ResizeObserver(find); ro.observe(screen);
    return () => ro.disconnect();
  }, [id, step]);

  const choose = (v) => { setId(v); setStep(0); setOn(true); };
  const go = (i) => { setStep(i); setOn(false); };
  const toggle = () => { if (over) setStep(0); setOn(over || !on); };

  return (
    <section ref={section} id="como-instalar" className={`${styles.section} ${seen ? "" : styles.wait}`}>
      <div className={styles.panel}>
        <div className={styles.head}>
          <h2 className={styles.title}>{t.titulo}</h2>
          <p className={styles.text}>{t.texto}</p>
          <div className={styles.picker}><Segmented label="Qual aparelho" options={TABS} value={id} onChange={choose} /></div>
        </div>

        <div ref={film} className={`${styles.film} ${playing ? "" : styles.paused}`}>
          <Screen key={id} id={id} step={step} at={at} still={still} />
          {!still && <button type="button" className={styles.play} onClick={toggle}>
            {over ? <Icon name="turn" size={22} /> : <svg viewBox="0 0 24 24" aria-hidden="true"><path d={on ? "M7 5h3.500v14H7zM13.500 5H17v14h-3.500z" : "M8 5l11 7-11 7z"} /></svg>}
            {over ? t.denovo : on ? t.parar : t.tocar}
          </button>}
        </div>

        <div className={styles.side}>
          <ol className={styles.steps}>
            {steps.map(({ nome, texto }, i) => (
              <li key={id + i} className={i === step ? styles.now : i < step ? styles.past : ""}>
                <button type="button" aria-current={i === step ? "step" : undefined} onClick={() => go(i)}>
                  <strong>{nome}</strong><span>{texto}</span>
                  <i aria-hidden="true">{i === step && <b key={step} className={still ? styles.whole : ""} onAnimationEnd={() => setStep(i + 1)} />}</i>
                </button>
              </li>
            ))}
          </ol>
          <p className={`${styles.end} ${over ? styles.show : ""}`} aria-hidden={!over}>{id === "computador" ? t.prontoComputador : t.pronto}</p>
          {device !== "app" && (device === "computador" && id !== "computador"
            ? <Button className={styles.go} href="#aplicativo">{t.qr}</Button>
            : <Button className={styles.go} status={status} onClick={start}><Icon name="download" size={22} />{botoes.baixar}</Button>)}
        </div>
      </div>
    </section>
  );
}
