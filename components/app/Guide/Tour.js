"use client";
/**
 * O guia pelo sistema, item por item do menu: acende o item, explica, abre a página e acende a parte da vez. As paradas vêm de stops.js.
 * onMenu("item" | "mais" | "pagina" | "fim"): a moldura abre o menu, a folha "Mais" ou recolhe os dois.
 * Depois da última parada vêm a animação dos aparelhos (Everywhere) e a janela do fim.
 * Quem pula, no convite ou no meio, também vê a animação; depois dela vai direto ao Início, sem a janela do fim.
 * O <dialog> prende o foco e segura os toques da página. Voltar no aparelho encerra.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Button from "@/components/atoms/Button/Button";
import useDemo from "@/hooks/useDemo";
import useReducedMotion from "@/hooks/useReducedMotion";
import useSettings from "@/hooks/useSettings";
import { useRules } from "@/services/rules";
import { setSample } from "@/services/sample";
import Cover from "./Cover";
import Everywhere from "@/components/app/Everywhere/Everywhere";
import { placeOf, scrollFor } from "./place";
import { firstStep, pathOf, stopsOf, WELCOME } from "./stops";
import styles from "./Guide.module.css";

const SETTLE = 900; // a página ainda rola e se arruma depois de abrir: o foco acompanha até ela parar
const MISSING = 1500; // a página abriu e a parte não apareceu: acende o título dela ou, sem ele, o cartão vai para o meio
const PRESS = 180;
const find = (at) => [...document.querySelectorAll(`[data-guia="${at}"]`)].find((el) => el.getClientRects().length);

/** Como a tela chama a pessoa: o autônomo pelo apelido, a empresa pelo nome dela e o admin pelo primeiro nome. */
const callOf = (area, s) => (area === "autonomo" ? s.apelido : area === "admin" ? s.nome?.split(" ")[0] : s.nome) || "";
/** at: -1 é o convite; depois da última parte, o fim. Entre os dois, as telas mostram a conta de exemplo. */
export default function Tour({ area, items, folded, onMenu, at, onAt: move, onDone: end }) {
  const [settings] = useSettings(), { values } = useRules(), data = useDemo(), router = useRouter(), calm = useReducedMotion();
  const [stops, setStops] = useState([]), [skipped, setSkipped] = useState(false);
  const ended = useRef(null), home = `/${area}`, [goal] = useState(() => firstStep(area, settings, data)); // com a conta de verdade, antes do exemplo
  const onAt = (n) => { setSample(n >= 0 && n < stops.length); move(n); }, onDone = () => { setSample(false); onMenu("fim"); end(); };
  useEffect(() => { setStops(stopsOf(area, settings, values, items, window.matchMedia("(max-width: 860px)").matches ? folded : [])); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  ended.current = onDone;
  useEffect(() => { const back = () => ended.current(); window.addEventListener("popstate", back); return () => window.removeEventListener("popstate", back); }, []);
  // A próxima página já vai carregando enquanto a pessoa lê.
  useEffect(() => { const next = stops.slice(at + 1).find((s) => s.page); if (next) router.prefetch(next.page); }, [stops, at, router]);
  const stop = stops[at], where = !stop ? "fim" : stop.inMore ? "mais" : stop.menu ? "item" : "pagina";
  useEffect(() => { onMenu(where); }, [where, at, onMenu]);
  const leave = (href = home) => { onDone(); if (window.location.pathname + window.location.search !== href) router.push(href); else window.scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" }); };

  const skip = () => { setSkipped(true); onAt(stops.length); };

  if (!stops.length) return null;
  const parts = stops.filter((s) => s.head);
  if (at < 0) return <Cover key="inicio" title={WELCOME[area][0]} text={WELCOME[area][1]} head="O que você vai ver" steps={parts} note="No guia, você vê uma conta de exemplo. Os nomes e os valores não são de verdade, e nada muda na sua conta." action="Começar" other="Agora não" onAction={() => onAt(0)} onLeave={skip} />;
  if (at === stops.length) return <Everywhere area={area} name={callOf(area, settings)} items={items} calm={calm} onGo={leave} onDone={() => (skipped ? leave() : onAt(at + 1))} />;
  if (at > stops.length) return <Cover key="fim" done title="Você já sabe usar" text="Para ver de novo, abra Ajuda, em Configurações." head={goal.text} steps={parts} note="O exemplo acabou. Daqui em diante, é a sua conta." action={goal.name} other="Ir para o Início" onAction={() => leave(goal.href)} onLeave={() => leave()} />;
  return <Walk stop={stop} at={at} calm={calm} onAt={onAt} onLeave={skip} />;
}

/** Uma parte acesa e o cartão que a explica. */
function Walk({ stop, at, calm, onAt, onLeave }) {
  const router = useRouter(), path = usePathname(), [spot, setSpot] = useState(null);
  const ref = useRef(null), card = useRef(null), title = useRef(null);
  const [pressed, setPressed] = useState(false), { page, at: target, menu, press } = stop, tap = menu || press, here = !page || path === pathOf(page);
  useEffect(() => { const el = ref.current; if (!el.open) el.showModal(); return () => el.close(); }, []);
  useEffect(() => { title.current.focus({ preventScroll: true }); }, [at]);
  useEffect(() => { if (page && window.location.pathname + window.location.search !== page) router.push(page); }, [page, router]);

  const look = useCallback((el) => {
    if (!card.current || !ref.current) return;
    const next = placeOf(el.getBoundingClientRect(), { width: card.current.offsetWidth, height: card.current.offsetHeight }, { width: ref.current.clientWidth, height: ref.current.clientHeight }, menu, press ? 4 : undefined);
    setSpot((old) => (JSON.stringify(old) === JSON.stringify(next) ? old : next));
  }, [menu, press]);
  useEffect(() => {
    // Enquanto a página troca, o cartão fica onde está e o foco se apaga.
    if (!here) { setSpot((old) => old && { ...old, hole: null }); return; }
    const began = performance.now();
    let frame = 0, found = null, until = 0;
    const move = () => found?.isConnected && look(found);
    const follow = (now) => {
      if (!found?.isConnected) {
        found = find(target) || (page && now - began > MISSING ? find("topo") : null);
        if (found && menu) {
          until = now + SETTLE; found.scrollIntoView({ block: "nearest" });
          // "Mais" abre por cima de tudo: o guia volta para a frente dele.
          if (found.closest("dialog")) { ref.current.close(); ref.current.showModal(); title.current.focus({ preventScroll: true }); }
        } else if (found) { until = now + SETTLE; if (press) found.scrollIntoView({ block: "nearest", inline: "center" }); window.scrollBy({ top: scrollFor(found.getBoundingClientRect(), { height: card.current.offsetHeight }, window.innerHeight), behavior: calm ? "auto" : "smooth" }); }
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
    window.addEventListener("scroll", move, { passive: true, capture: true });
    return () => { cancelAnimationFrame(frame); grown.disconnect(); window.removeEventListener("resize", move); window.removeEventListener("scroll", move, { capture: true }); };
  }, [at, target, page, menu, press, here, look, calm]);

  // No menu e nas abas, o item afunda antes de a página abrir, como em um toque de verdade.
  const next = () => { if (pressed) return; if (!tap || calm) return onAt(at + 1); setPressed(true); setTimeout(() => { setPressed(false); onAt(at + 1); }, PRESS); };
  const keys = (e) => { if (e.key === "ArrowRight") next(); if (e.key === "ArrowLeft" && at > 0) onAt(at - 1); };
  return (
    <dialog ref={ref} className={styles.tour} aria-labelledby="guia-parte" onCancel={(e) => { e.preventDefault(); onLeave(); }} onKeyDown={keys}>
      <div className={`${styles.hole} ${spot?.hole ? "" : styles.shut} ${tap ? styles.item : ""} ${pressed ? styles.pressed : ""}`} style={spot?.hole || undefined} aria-hidden="true" onClick={tap ? next : undefined}><i /></div>
      <div ref={card} className={`${styles.card} ${spot ? "" : styles.middle}`} style={spot?.card}>
        <div className={styles.top}><p><strong>{stop.chapter}, {stop.n} de {stop.of}</strong><span>Conta de exemplo</span></p><button type="button" className={styles.skip} onClick={onLeave}>Pular</button></div>
        <div key={at} className={styles.words} aria-live="polite">
          <h2 ref={title} id="guia-parte" tabIndex={-1}>{stop.title}</h2>
          <p>{stop.text}</p>
        </div>
        <div className={styles.acts}>
          {at > 0 && <Button full variant="quiet" onClick={() => onAt(at - 1)}>Voltar</Button>}
          <Button full status={here ? "idle" : "loading"} onClick={next}>{stop.head || press ? "Abrir" : "Próximo"}</Button>
        </div>
      </div>
    </dialog>
  );
}
