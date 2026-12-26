"use client";
/**
 * SiteDevices: o mesmo sistema no celular, no tablet e no computador.
 *
 * Imagem:    um aparelho só, que muda de tamanho. As peças da tela se rearrumam
 *            como no sistema de verdade: o menu sai de baixo e vai para o lado.
 * Driver:    o ponto laranja na borda. A pessoa puxa e a tela estica; ao soltar,
 *            para no aparelho mais perto. Os botões fazem o mesmo, sem arrastar.
 * Chegada:   cresce sozinho uma vez, do celular ao computador.
 * Tablet:    lado a lado, como no computador.
 * Mobile:    título, aparelho e os botões logo abaixo, tudo em uma tela.
 */
import { useEffect, useRef, useState } from "react";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import Segmented from "@/components/molecules/Segmented/Segmented";
import useInstall from "@/hooks/useInstall";
import useReducedMotion from "@/hooks/useReducedMotion";
import useReveal from "@/hooks/useReveal";
import { useLive } from "@/lib/regras-agora";
import { shown } from "@/lib/siteRules";
import { SITE } from "@/lib/siteTexts";
import styles from "./SiteDevices.module.css";

const t = SITE.aparelhos;

/** a: largura dividida pela altura. h e w: quanto ocupa do espaço, no máximo. */
const DEVICES = [
  { id: "celular", name: "Celular", a: 0.5, h: 1, w: 0.6 },
  { id: "tablet", name: "Tablet", a: 0.76, h: 0.96, w: 0.8 },
  { id: "computador", name: "Computador", a: 1.56, h: 0.9, w: 0.88 },
];
const GROW = [900, 2100]; // quando vira tablet e computador, na chegada
const MIN = 120;

export default function SiteDevices() {
  const [section, seen] = useReveal("0px 0px -35% 0px");
  const [example] = shown(useLive(), ["estoque"]);
  const [id, setId] = useState(DEVICES[0].id);
  const [pull, setPull] = useState(null); // largura enquanto a pessoa puxa
  const { status, start } = useInstall();
  const still = useReducedMotion();
  const stage = useRef(null);
  const timers = useRef([]);
  const now = DEVICES.find((d) => d.id === id);

  const stop = () => timers.current.forEach(clearTimeout);
  useEffect(() => {
    if (!seen) return;
    timers.current = still ? [setTimeout(() => setId("computador"), 0)] : GROW.map((ms, i) => setTimeout(() => setId(DEVICES[i + 1].id), ms));
    return stop;
  }, [seen, still]);

  const drag = (e) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const box = stage.current.getBoundingClientRect();
    const wide = (d) => Math.min(box.width * d.w, box.height * d.h * d.a);
    const want = 2 * (e.clientX - box.left - box.width / 2); // cresce para os dois lados
    const w = Math.min(wide(DEVICES[2]), Math.max(MIN, want));
    setPull(w);
    setId(DEVICES.reduce((best, d) => (Math.abs(wide(d) - w) < Math.abs(wide(best) - w) ? d : best)).id);
  };

  return (
    <section ref={section} id="qualquer-lugar" className={`${styles.section} ${seen ? "" : styles.wait}`}>
      <div className={styles.copy}>
        <h2 className={styles.title}>{t.titulo}</h2>
        <p className={styles.text}><span>{t.texto}</span> <span>{t.texto2}</span></p>
        <div className={styles.picker}><Segmented label="Aparelho" options={DEVICES} value={id} onChange={(v) => { stop(); setId(v); }} /><p>{t.puxe}</p></div>
        <Button className={styles.go} status={status} doneLabel="Instalado" onClick={start}><Icon name="download" />{t.botao}</Button>
      </div>

      <div ref={stage} className={styles.stage} aria-hidden="true">
        <div className={`${styles.device} ${styles[id]} ${pull ? styles.pulling : ""}`} style={{ "--a": now.a, "--h": now.h, "--w": now.w, ...(pull && { width: pull }) }}>
          <span className={styles.base} />
          <div className={styles.screen}>
            <span className={styles.hello} />
            <div className={styles.now}>
              <span className={styles.mark}><BrandMark key={id} state="join" /></span>
              <span className={styles.role}><span>{example.name}</span><b>{t.exemploValor}</b></span>
            </div>
            {[0, 1, 2, 3].map((i) => <span key={i} className={`${styles.tile} ${styles[`t${i}`]}`}><BrandMark state="empty" /></span>)}
            <div className={styles.menu}>{[0, 1, 2, 3].map((i) => <i key={i} style={{ "--i": i }} />)}</div>
          </div>
          <span className={styles.handle}
            onPointerDown={(e) => { stop(); e.currentTarget.setPointerCapture(e.pointerId); }}
            onPointerMove={drag} onPointerUp={() => setPull(null)} onPointerCancel={() => setPull(null)} />
        </div>
      </div>
    </section>
  );
}
