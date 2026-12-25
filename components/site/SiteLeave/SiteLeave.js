"use client";
/**
 * SiteLeave: a passagem entre o site e a tela de acesso, nos dois sentidos.
 *
 * Driver:    clique em qualquer link para /entrar dentro do site
 * Camadas:   página (0) · painel da marca em círculo, a partir do clique (100)
 * Emenda:    o painel é o mesmo componente da tela de acesso, em 100%. A cor vai
 *            em sessionStorage; o layout a lê antes da primeira pintura e a
 *            tela de acesso começa coberta, para as duas páginas parecerem uma.
 * Volta:     o site nasce coberto (data-volta) e a cor se recolhe na logo.
 */
import { useEffect, useRef, useState } from "react";
import AuthPanel from "@/components/organisms/AuthPanel/AuthPanel";
import styles from "./SiteLeave.module.css";

const JOIN = 330;
const LEAVE = 1000;
const HOLD = 260;
const CLOSE = 760;

export default function SiteLeave({ children, ...rest }) {
  const [exit, setExit] = useState(null);
  const [joined, setJoined] = useState(false);
  const timers = useRef([]);

  useEffect(() => {
    // Ao voltar pelo navegador, a página pode vir da memória ainda coberta.
    const reset = () => { timers.current.forEach(clearTimeout); setExit(null); setJoined(false); };
    window.addEventListener("pageshow", reset);
    return () => { window.removeEventListener("pageshow", reset); timers.current.forEach(clearTimeout); };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (!root.dataset.volta) return;
    const open = setTimeout(() => { root.dataset.volta = "abrindo"; }, HOLD);
    const end = setTimeout(() => { delete root.dataset.volta; }, HOLD + CLOSE);
    return () => { clearTimeout(open); clearTimeout(end); };
  }, []);

  const click = (e) => {
    const link = e.target.closest('a[href^="/entrar"]');
    // Abrir em outra aba e movimento reduzido seguem como link comum.
    if (!link || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    e.preventDefault();
    if (exit) return;
    const href = link.getAttribute("href");
    const color = link.dataset.cor || (href.includes("cadastro") ? "laranja" : "azul");
    const box = link.getBoundingClientRect();
    // Enter no teclado não tem posição: a cor nasce no meio do link.
    const keyboard = e.detail === 0;
    const x = keyboard ? box.left + box.width / 2 : e.clientX;
    const y = keyboard ? box.top + box.height / 2 : e.clientY;
    // Raio exato até o canto mais distante, para a onda durar o tempo todo.
    const r = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    setExit({ color, x, y, r });
    timers.current = [
      setTimeout(() => setJoined(true), JOIN),
      setTimeout(() => {
        try { sessionStorage.setItem("chegada", color); } catch {}
        window.location.href = href;
      }, LEAVE),
    ];
  };

  return (
    <div {...rest} onClick={click}>
      <div className={styles.back} aria-hidden="true">
        <AuthPanel bare view="cadastro" progress={0} joined failed={0} theme="encontro" onTheme={() => {}} />
      </div>
      {children}
      {exit && (
        <div className={styles.cover} style={{ "--x": `${exit.x}px`, "--y": `${exit.y}px`, "--r": `${exit.r}px` }} aria-hidden="true">
          <AuthPanel bare view={exit.color === "laranja" ? "cadastro" : "inicio"} progress={0} joined={joined} failed={0}
            theme="encontro" onTheme={() => {}} />
        </div>
      )}
    </div>
  );
}
