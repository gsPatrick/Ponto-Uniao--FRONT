"use client";
/**
 * Everywhere: o fim do guia, nas três áreas. "Use o Ponto União no celular, no tablet, no computador ou no navegador."
 *
 * Imagem:   um aparelho só, que se transforma, com o menu e o nome da própria pessoa na tela. Cada aparelho ocupa um lugar vazio.
 *           No fim, os três ficam lado a lado, com o ponto grande atrás.
 * Driver:   o tempo, uma vez só (TIMES). "Pular" vai direto ao fim; "Ver de novo" recomeça.
 * Fim:      o botão de baixar, com o nome do aparelho em uso. Quem já está no aplicativo só continua.
 * Menos movimento: abre no fim, parado.
 */
import { useEffect, useRef, useState } from "react";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import useInstall from "@/hooks/useInstall";
import { APPS } from "@/lib/apps";
import { downloadName } from "@/lib/thisDevice";
import styles from "./Everywhere.module.css";

const KINDS = ["celular", "tablet", "computador", "navegador"];
const PLACES = ["no celular", "no tablet", "no computador", "ou no navegador", "onde você estiver"];
const END = KINDS.length;
const TIMES = [2100, 3800, 5500, 7400]; // quando vira tablet, computador, navegador e, por fim, os três juntos

/** filled: quantos lugares já têm o ponto. */
function Device({ kind, className = "", name, icons, filled }) {
  return (
    <div className={`${styles.device} ${styles[kind]} ${className}`}>
      <span className={styles.base} />
      <div className={styles.address}><i /><i /><i /><span><Icon name="lock" />Ponto União</span></div>
      <div className={styles.screen}>
        <span className={styles.hello}>{name ? `Olá, ${name}` : "Olá!"}</span>
        <div className={styles.now}><BrandMark key={kind} state="join" /></div>
        {KINDS.map((k, i) => <span key={k} className={`${styles.tile} ${styles[`t${i}`]}`}><BrandMark key={i < filled} state={i < filled ? "join" : "empty"} /></span>)}
        <div className={styles.menu}>{icons.map((icon, i) => <span key={icon} style={{ "--i": i }}><Icon name={icon} /></span>)}</div>
      </div>
    </div>
  );
}

/** name: como a pessoa é chamada. items: o menu dela. calm: menos movimento. onGo(endereço): sai do guia e abre a página de baixar. */
export default function Everywhere({ area, name, items, calm, onGo, onDone }) {
  const [at, setAt] = useState(calm ? END : 0), [turn, setTurn] = useState(0);
  const { device, ready, status, install } = useInstall(area);
  const ref = useRef(null), title = useRef(null), ended = at === END, inside = device === "app", installed = status === "done";
  useEffect(() => { const el = ref.current; if (!el.open) el.showModal(); title.current.focus(); return () => el.close(); }, []);
  useEffect(() => {
    if (calm) { setAt(END); return; }
    const timers = TIMES.map((ms, i) => setTimeout(() => setAt((n) => Math.max(n, i + 1)), ms));
    return () => timers.forEach(clearTimeout);
  }, [turn, calm]);
  const again = () => { setAt(0); setTurn(turn + 1); };
  const download = () => (ready ? install() : onGo(`${APPS[area].path}${area === "admin" || device === "computador" ? "" : "?passos"}`));
  const same = { name, icons: items.slice(0, 4).map((i) => i.icon) };
  return (
    <dialog ref={ref} className={`${styles.root} ${ended ? styles.ended : ""}`} aria-labelledby="em-todo-lugar" onCancel={(e) => { e.preventDefault(); onDone(); }}>
      {!calm && <button type="button" className={styles.corner} onClick={ended ? again : () => setAt(END)}>{ended ? "Ver de novo" : "Pular"}</button>}
      <div className={styles.copy}>
        <h2 ref={title} id="em-todo-lugar" tabIndex={-1}>
          <span className="sr-only">Use o Ponto União no celular, no tablet, no computador ou no navegador.</span>
          <span aria-hidden="true" className={styles.lead}>Use o Ponto União</span>
          <span aria-hidden="true" className={styles.places}>{PLACES.map((p, i) => <span key={p} className={i === at ? styles.here : i < at ? styles.gone : ""}>{p}</span>)}</span>
        </h2>
        <p className={styles.text}>A conta é a mesma em todos. Comece em um e continue no outro.</p>
      </div>
      <div key={turn} className={styles.stage} aria-hidden="true">
        <span className={styles.dot} />
        <Device kind={KINDS[at] ?? "computador"} className={`${styles.main} ${ended ? styles.family : ""}`} filled={at + 1} {...same} />
        <Device kind="tablet" className={styles.left} filled={END} {...same} />
        <Device kind="celular" className={styles.right} filled={END} {...same} />
      </div>
      <div className={styles.acts}>
        {device && (inside ? <Button full onClick={onDone}>Continuar</Button> : <>
          <Button full status={status} doneLabel="Instalado" onClick={download}><Icon name="download" size={22} />{downloadName(device, ready)}</Button>
          <button type="button" className={styles.later} onClick={onDone}>{installed ? "Continuar" : "Continuar no navegador"}</button>
        </>)}
      </div>
    </dialog>
  );
}
