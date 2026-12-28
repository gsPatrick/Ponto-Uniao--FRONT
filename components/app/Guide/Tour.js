"use client";
/**
 * O passeio: a tela escurece, a parte da vez fica acesa e um cartão explica.
 * As partes se marcam com data-guia; no menu, é o endereço do item. O <dialog> prende o foco e segura os toques da página.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import useDemo from "@/hooks/useDemo";
import useReducedMotion from "@/hooks/useReducedMotion";
import useSettings from "@/hooks/useSettings";
import { placeOf, scrollFor } from "./place";
import { firstStep, stopsOf } from "./stops";
import styles from "./Guide.module.css";

const SETTLE = 900; // a página ainda rola depois da troca: o foco acompanha até ela parar
const find = (at) => document.querySelector(`[data-guia="${at}"]`);
/** Menu escondido fica fora da janela: conta como parte que não está na tela. */
const seen = (at) => { const r = find(at)?.getBoundingClientRect(); return !!r && r.width > 0 && r.height > 0 && r.right > 0 && r.left < window.innerWidth; };

/** at: -1 é o convite; depois da última parte, o fim. */
export default function Tour({ area, again, onDone }) {
  const [settings] = useSettings(), data = useDemo(), router = useRouter(), calm = useReducedMotion();
  const [at, setAt] = useState(again ? 0 : -1), [stops, setStops] = useState([]), [spot, setSpot] = useState(null);
  const ref = useRef(null), card = useRef(null), title = useRef(null);
  const stop = stops[at], end = at >= stops.length, goal = firstStep(area, settings, data);
  useEffect(() => { setStops(stopsOf(area, settings).filter((s) => seen(s.at))); const el = ref.current; if (!el.open) el.showModal(); return () => el.close(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { title.current?.focus({ preventScroll: true }); }, [at, stops]);

  const look = useCallback(() => {
    const el = stop && find(stop.at);
    if (!el || !card.current) return setSpot(null);
    const next = placeOf(el.getBoundingClientRect(), { width: card.current.offsetWidth, height: card.current.offsetHeight }, { width: ref.current.clientWidth, height: ref.current.clientHeight });
    setSpot((old) => (JSON.stringify(old) === JSON.stringify(next) ? old : next));
  }, [stop]);
  useEffect(() => {
    const el = stop && find(stop.at);
    if (!el) { look(); return; }
    if (!el.closest("#menu")) window.scrollBy({ top: scrollFor(el.getBoundingClientRect(), { height: card.current.offsetHeight }, window.innerHeight), behavior: calm ? "auto" : "smooth" });
    const until = performance.now() + SETTLE;
    let frame = 0;
    const follow = (now) => { look(); if (now < until) frame = requestAnimationFrame(follow); };
    frame = requestAnimationFrame(follow);
    window.addEventListener("resize", look);
    window.addEventListener("scroll", look, { passive: true });
    return () => { cancelAnimationFrame(frame); window.removeEventListener("resize", look); window.removeEventListener("scroll", look); };
  }, [stop, look, calm]);

  const leave = (href) => { onDone(); if (href) router.push(href); else window.scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" }); };
  const keys = (e) => { if (at < 0 || end) return; if (e.key === "ArrowRight") setAt(at + 1); if (e.key === "ArrowLeft" && at > 0) setAt(at - 1); };
  const [name, text] = at < 0 ? ["Quer conhecer a tela?", "Mostramos onde fica cada coisa. Leva menos de um minuto."] : end ? ["Tudo pronto", `${goal.text} Para ver o guia de novo, abra Ajuda, em Configurações.`] : [stop.title, stop.text];
  return (
    <dialog ref={ref} className={styles.tour} aria-labelledby="guia-parte" onCancel={(e) => { e.preventDefault(); leave(); }} onKeyDown={keys}>
      <div className={`${styles.hole} ${spot ? "" : styles.shut}`} style={spot?.hole} aria-hidden="true"><i /></div>
      <div ref={card} className={`${styles.card} ${spot ? "" : styles.middle}`} style={spot?.card}>
        {!stop && <BrandMark key={String(end)} state="join" />}
        <div key={at} className={styles.words} aria-live="polite">
          {stop && <small>{at + 1} de {stops.length}</small>}
          <h2 ref={title} id="guia-parte" tabIndex={-1}>{name}</h2>
          <p>{text}</p>
        </div>
        <div className={styles.acts}>
          {at < 0 ? <><Button onClick={() => setAt(0)}>Mostrar</Button><Button variant="quiet" onClick={() => leave()}>Agora não</Button></>
            : end ? <><Button onClick={() => leave(goal.href)}>{goal.name}</Button><Button variant="quiet" onClick={() => leave()}>Ficar no Início</Button></>
              : <><Button onClick={() => setAt(at + 1)}>Próximo</Button>{at > 0 && <Button variant="quiet" onClick={() => setAt(at - 1)}>Voltar</Button>}<button type="button" className={styles.skip} onClick={() => leave()}>Pular</button></>}
        </div>
      </div>
    </dialog>
  );
}
