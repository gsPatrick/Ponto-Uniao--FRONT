"use client";
/**
 * Everywhere: o fim do guia, nas três áreas. "Use o Ponto União no celular, no tablet, no computador ou no navegador."
 *
 * Abertura: a logo no meio e uma frase que diz do que se trata. Depois ela sobe para o alto e o celular entra.
 * Imagem:   celular, tablet e computador, com o menu e o nome da própria pessoa. Na troca, um estica até a forma do outro enquanto some.
 *           No navegador, os três aparecem juntos, cada um com a barra do endereço. No fim, as barras somem e os três ficam.
 * Fluidez:  nada muda de tamanho durante a cena. Só transform e opacity, que a placa de vídeo anima sozinha; as escalas saem de uma medida só.
 * Fundo:    cada cor nasce no ponto da logo, que está inteira no alto, e cresce até tomar a tela. Nenhuma recolhe. O ponto já fica com a
 *           próxima cor antes de ela sair. Nunca uma bola solta: sem o U, parece a logo cortada.
 * Driver:   o tempo, uma vez só (TIMES). "Pular" vai direto ao fim; "Ver de novo" recomeça.
 * Fim:      o botão de baixar, com o nome do aparelho em uso. Quem já está no aplicativo só continua.
 * Menos movimento: abre no fim, parado.
 */
import { Fragment, useEffect, useLayoutEffect, useRef, useState } from "react";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import useInstall from "@/hooks/useInstall";
import { APPS } from "@/lib/apps";
import { downloadName } from "@/lib/thisDevice";
import styles from "./Everywhere.module.css";

const KINDS = ["celular", "tablet", "computador"];
const PLACES = ["no celular", "no tablet", "no computador", "ou no navegador", "onde você estiver"];
const OPEN = -1, WEB = 3, END = 4;
const TIMES = [5900, 9400, 12000, 14600, 18500]; // quando entra o celular, vira tablet, computador, os três no navegador e, por fim, os três
const ROOMS = [0, 1, 2, 3];

const SHARE = [0.2, 0.36, 1], SIDE = [0.52, -0.5, 0]; // com os três juntos: a largura e o lugar de cada um, em relação ao computador

/** O texto se escreve letra por letra. O lugar já está guardado, então nada pula. from: quando começa; each: o tempo de cada letra, em ms. */
function Typed({ text, from, each }) {
  let n = 0;
  return text.split(" ").map((word, w) => <Fragment key={w}>{w > 0 && " "}<span className={styles.word}>{[...word].map((c, i) => <span key={i} className={styles.letter} style={{ "--em": `${from + (n++ + w) * each}ms`, "--cada": `${each}ms` }}>{c}</span>)}</span></Fragment>);
}

/** k: qual aparelho. at: a cena. Espera na forma do anterior, sai na forma do próximo. */
function Device({ k, at, name, icons }) {
  const kind = KINDS[k], together = at >= WEB, seen = at >= k, filled = together ? 4 : k + 1;
  return (
    <div data-aparelho className={`${styles.device} ${styles[kind]} ${together ? styles.family : at === k ? styles.current : seen ? styles.past : styles.next} ${at === WEB ? styles.web : ""}`}>
      <span className={styles.base} />
      <div className={styles.glass}>
        <div className={styles.address}><i /><i /><i /><span><Icon name="lock" />Ponto União</span></div>
        <div className={styles.screen}>
          <span className={styles.hello}>{name ? `Olá, ${name}` : "Olá!"}</span>
          <div className={styles.now}><BrandMark key={seen} state={seen ? "join" : "empty"} /></div>
          {ROOMS.map((i) => <span key={i} className={`${styles.tile} ${styles[`t${i}`]}`}><BrandMark key={seen && i < filled} state={seen && i < filled ? "join" : "empty"} /></span>)}
          <div className={styles.menu}>{icons.map((icon, i) => <span key={icon} style={{ "--i": i }}><Icon name={icon} /></span>)}</div>
        </div>
      </div>
    </div>
  );
}

/** name: como a pessoa é chamada. items: o menu dela. calm: menos movimento. onGo(endereço): sai do guia e abre a página de baixar. */
export default function Everywhere({ area, name, items, calm, onGo, onDone }) {
  const [at, setAt] = useState(calm ? END : OPEN), [turn, setTurn] = useState(0);
  const { device, ready, status, install } = useInstall(area);
  const ref = useRef(null), title = useRef(null), logo = useRef(null), stage = useRef(null), ended = at === END, inside = device === "app", installed = status === "done";
  // Abre antes de medir: fechada, a janela mede zero e a logo nasceria no alto.
  useLayoutEffect(() => { const el = ref.current; if (!el.open) el.showModal(); title.current.focus(); return () => el.close(); }, []);
  useEffect(() => {
    if (calm) { setAt(END); return; }
    const timers = TIMES.map((ms, i) => setTimeout(() => setAt((n) => Math.max(n, i)), ms));
    return () => timers.forEach(clearTimeout);
  }, [turn, calm]);
  // Mede uma vez: onde está o ponto da logo, de onde sai a cor, e a escala de cada aparelho em cada cena.
  useLayoutEffect(() => {
    const el = ref.current, box = logo.current, put = (to, vars) => { for (const k in vars) to.style.setProperty(k, vars[k]); };
    const measure = () => {
      const a = el.getBoundingClientRect(), b = box.getBoundingClientRect();
      put(el, { "--x": `${b.left - a.left + b.width / 2}px`, "--y": `${b.top - a.top + el.scrollTop + b.height * (18 / 64)}px`, "--lado": `${a.width / 2 - (b.left - a.left + b.width / 2)}px`, "--meio": `${a.height * 0.34 - (b.top - a.top + b.height / 2)}px` });
      const all = [...stage.current.querySelectorAll("[data-aparelho]")], w = all.map((d) => d.offsetWidth), h = all.map((d) => d.offsetHeight);
      const wide = Math.min(stage.current.offsetWidth * 0.68, stage.current.offsetHeight * 1.34);
      all.forEach((d, k) => put(d, { "--f": (SHARE[k] * wide) / w[k], "--side": `${SIDE[k] * wide}px`, "--ix": (w[k - 1] ?? w[k]) / w[k], "--iy": (h[k - 1] ?? h[k]) / h[k], "--ox": (w[k + 1] ?? w[k]) / w[k], "--oy": (h[k + 1] ?? h[k]) / h[k] }));
    };
    measure();
    const frame = requestAnimationFrame(() => el.setAttribute("data-pronto", ""));
    const watch = new ResizeObserver(measure); for (const one of [el, box, box.parentElement, stage.current]) watch.observe(one);
    return () => { cancelAnimationFrame(frame); watch.disconnect(); };
  }, [turn]);
  const again = () => { setAt(OPEN); setTurn(turn + 1); };
  const download = () => (ready ? install() : onGo(`${APPS[area].path}${area === "admin" || device === "computador" ? "" : "?passos"}`));
  const icons = items.slice(0, 4).map((i) => i.icon);
  return (
    <dialog ref={ref} className={`${styles.root} ${at >= WEB ? styles.together : ""} ${ended ? styles.ended : ""}`} data-cena={at} aria-labelledby="em-todo-lugar" onCancel={(e) => { e.preventDefault(); onDone(); }}>
      <div key={`fundo${turn}`} className={styles.sky} aria-hidden="true">{[1, 2, 3, 4].map((n) => <i key={n} className={at >= n ? styles.full : ""} />)}</div>
      {!calm && <button type="button" className={styles.corner} onClick={ended ? again : () => setAt(END)}>{ended ? "Ver de novo" : "Pular"}</button>}
      {!calm && <div key={`abertura${turn}`} className={styles.intro} aria-hidden="true">
        <strong><Typed text="O Ponto União se adapta à sua rotina." from={800} each={46} /></strong>
        <p><Typed text="Em casa, na rua ou no trabalho, use no aparelho que estiver com você." from={2800} each={24} /></p>
      </div>}
      <div className={styles.copy}>
        <span ref={logo} className={styles.logo} aria-hidden="true"><span className={styles.mark}><BrandMark key={turn} state="join" /></span></span>
        <h2 ref={title} id="em-todo-lugar" tabIndex={-1}>
          <span className="sr-only">Use o Ponto União no celular, no tablet, no computador ou no navegador de qualquer aparelho.</span>
          <span aria-hidden="true" className={styles.lead}>Use o Ponto União</span>
          <span aria-hidden="true" className={styles.places}>{PLACES.map((p, i) => <span key={p} className={i === at ? styles.here : i < at ? styles.gone : ""}>{p}</span>)}</span>
        </h2>
        <div className={styles.text}><p className={at === WEB ? styles.shown : ""} aria-hidden={at !== WEB}>Em qualquer aparelho, sem baixar nada.</p><p className={ended ? styles.shown : ""}>A conta é a mesma em todos. Comece em um e continue no outro.</p></div>
      </div>
      <div key={turn} ref={stage} className={styles.stage} aria-hidden="true">
        {KINDS.map((kind, k) => <Device key={kind} k={k} at={at} name={name} icons={icons} />)}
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
