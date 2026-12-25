"use client";
/**
 * Menu do site em celular e tablet. Desce por baixo do topo, que continua à vista
 * com o botão de fechar. Não é <dialog>: a animação de entrada precisa passar por cima.
 */
import { useEffect, useRef } from "react";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import useInstall from "@/hooks/useInstall";
import styles from "./SiteMenu.module.css";

const LINKS = [["/#trabalhar", "Para trabalhar"], ["/#empresas", "Para empresas"], ["/#escala", "Escala 5x2"], ["/#como-funciona", "Como funciona"], ["/#funcoes", "Funções"], ["/#duvidas", "Dúvidas"]];

export default function SiteMenu({ open, onClose }) {
  const panel = useRef(null);
  const { status, start } = useInstall();
  const close = useRef(onClose);
  close.current = onClose;

  // Aberto: o resto da página não rola nem recebe foco. Esc fecha; janela larga dispensa o menu.
  useEffect(() => {
    if (!open) return;
    const header = panel.current.closest("header");
    const rest = [...header.parentElement.children].filter((el) => el !== header && !el.inert);
    const wide = window.matchMedia("(min-width: 1181px)");
    const root = document.documentElement;
    const shut = () => close.current();
    const key = (e) => { if (e.key === "Escape") { shut(); header.querySelector("[aria-controls]").focus(); } };
    rest.forEach((el) => { el.inert = true; });
    root.style.overflow = "hidden";
    window.addEventListener("keydown", key);
    window.addEventListener("pagehide", shut); // ao voltar pelo navegador, o menu está fechado
    wide.addEventListener("change", shut);
    return () => {
      rest.forEach((el) => { el.inert = false; });
      root.style.overflow = "";
      window.removeEventListener("keydown", key);
      window.removeEventListener("pagehide", shut);
      wide.removeEventListener("change", shut);
    };
  }, [open]);

  return (
    <div ref={panel} id="menu-do-site" className={`${styles.panel} ${open ? styles.open : ""}`}>
      <nav aria-label="Seções" className={styles.links}>
        {LINKS.map(([href, name], i) => <a key={href} href={href} style={{ "--i": i }} onClick={onClose}>{name}</a>)}
      </nav>
      <div className={styles.actions} style={{ "--i": LINKS.length }}>
        <Button status={status} doneLabel="Instalado" onClick={start}><Icon name="download" />Baixar o aplicativo</Button>
        <Button variant="quiet" className={styles.enter} href="/entrar">Entrar</Button>
      </div>
    </div>
  );
}
