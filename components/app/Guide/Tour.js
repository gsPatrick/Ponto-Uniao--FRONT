"use client";
/**
 * O guia pelo sistema: abre cada página, escurece a tela, acende a parte da vez e um cartão explica.
 * O <dialog> prende o foco e segura os toques da página. Voltar no aparelho encerra.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import useDemo from "@/hooks/useDemo";
import useReducedMotion from "@/hooks/useReducedMotion";
import useSettings from "@/hooks/useSettings";
import { useRules } from "@/services/rules";
import { placeOf, scrollFor } from "./place";
import { firstStep, pathOf, stopsOf, WELCOME } from "./stops";
import styles from "./Guide.module.css";

const SETTLE = 900; // a página ainda rola e se arruma depois de abrir: o foco acompanha até ela parar
const MISSING = 1500; // a página abriu e a parte não apareceu: o cartão vai para o meio
const find = (at) => [...document.querySelectorAll(`[data-guia="${at}"]`)].find((el) => el.getClientRects().length);

/** at: -1 é o convite; depois da última parte, o fim. */
export default function Tour({ area, at, onAt, onDone }) {
  const [settings] = useSettings(), { values } = useRules(), data = useDemo(), router = useRouter(), path = usePathname(), calm = useReducedMotion();
  const [stops, setStops] = useState([]), [spot, setSpot] = useState(null);
  const ref = useRef(null), card = useRef(null), title = useRef(null), ended = useRef(null);
  const stop = stops[at], end = stops.length > 0 && at >= stops.length, goal = firstStep(area, settings, data), home = `/${area}`;
  const page = stop?.page, target = stop?.at, here = !!page && path === pathOf(page);
  useEffect(() => { setStops(stopsOf(area, settings, values, (p) => p === home || !!document.querySelector(`[data-guia="${p}"]`))); const el = ref.current; if (!el.open) el.showModal(); return () => el.close(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { title.current?.focus({ preventScroll: true }); }, [at, stops]);
  ended.current = onDone;
  useEffect(() => { const back = () => ended.current(); window.addEventListener("popstate", back); return () => window.removeEventListener("popstate", back); }, []);

  useEffect(() => { if (page && window.location.pathname !== pathOf(page)) router.push(page); }, [page, router]);
  // A próxima página já vai carregando enquanto a pessoa lê.
  useEffect(() => { if (stops[at + 1]) router.prefetch(stops[at + 1].page); }, [stops, at, router]);

  const look = useCallback((el) => {
    if (!card.current || !ref.current) return;
    const next = placeOf(el.getBoundingClientRect(), { width: card.current.offsetWidth, height: card.current.offsetHeight }, { width: ref.current.clientWidth, height: ref.current.clientHeight });
    setSpot((old) => (JSON.stringify(old) === JSON.stringify(next) ? old : next));
  }, []);
  useEffect(() => {
    if (!target) { setSpot(null); return; }
    // Enquanto a página troca, o cartão fica onde está e o foco se apaga.
    if (!here) { setSpot((old) => old && { ...old, hole: null }); return; }
    const began = performance.now();
    let frame = 0, found = null, until = 0;
    const move = () => found?.isConnected && look(found);
    const follow = (now) => {
      if (!found?.isConnected) {
        found = find(target);
        if (found) { until = now + SETTLE; window.scrollBy({ top: scrollFor(found.getBoundingClientRect(), { height: card.current.offsetHeight }, window.innerHeight), behavior: calm ? "auto" : "smooth" }); }
        else if (now - began > MISSING) setSpot(null);
      }
      move();
      if (!found || now < until) frame = requestAnimationFrame(follow);
    };
    frame = requestAnimationFrame(follow);
    // O que chega depois da página, como uma lista, muda o tamanho da parte.
    const grown = new ResizeObserver(move);
    grown.observe(document.body);
    window.addEventListener("resize", move);
    window.addEventListener("scroll", move, { passive: true });
    return () => { cancelAnimationFrame(frame); grown.disconnect(); window.removeEventListener("resize", move); window.removeEventListener("scroll", move); };
  }, [at, target, here, look, calm]);

  const leave = (href = home) => { onDone(); if (window.location.pathname + window.location.search !== href) router.push(href); else window.scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" }); };
  const keys = (e) => { if (at < 0 || end) return; if (e.key === "ArrowRight") onAt(at + 1); if (e.key === "ArrowLeft" && at > 0) onAt(at - 1); };
  const [name, text] = stop ? [stop.title, stop.text] : end ? ["Você já sabe usar", `${goal.text} Para ver o guia de novo, abra Ajuda, em Configurações.`] : WELCOME[area];
  return (
    <dialog ref={ref} className={styles.tour} aria-labelledby="guia-parte" onCancel={(e) => { e.preventDefault(); leave(); }} onKeyDown={keys}>
      <div className={`${styles.hole} ${spot?.hole ? "" : styles.shut}`} style={spot?.hole || undefined} aria-hidden="true"><i /></div>
      <div ref={card} className={`${styles.card} ${spot ? "" : styles.middle}`} style={spot?.card}>
        {!stop && <BrandMark key={String(end)} state="join" />}
        <div key={at} className={styles.words} aria-live="polite">
          {stop && <small>{at + 1} de {stops.length}</small>}
          <h2 ref={title} id="guia-parte" tabIndex={-1}>{name}</h2>
          <p>{text}</p>
        </div>
        <div className={styles.acts}>
          {end ? <><Button onClick={() => leave(goal.href)}>{goal.name}</Button><Button variant="quiet" onClick={() => leave()}>Ir para o Início</Button></>
            : !stop ? <><Button onClick={() => onAt(0)}>Começar</Button><Button variant="quiet" onClick={() => leave()}>Agora não</Button></>
              : <><Button onClick={() => onAt(at + 1)}>Próximo</Button>{at > 0 && <Button variant="quiet" onClick={() => onAt(at - 1)}>Voltar</Button>}<button type="button" className={styles.skip} onClick={() => leave()}>Pular</button></>}
        </div>
      </div>
    </dialog>
  );
}
