"use client";
/** Topo do site. Com o mouse, o fundo e o ponto deslizam de um link para o outro. Até 1180 px, as seções vão para o menu. */
import { useState } from "react";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import { linksOf } from "@/components/site/links";
import { SITE } from "@/lib/siteTexts";
import SiteMenu from "./SiteMenu";
import styles from "./SiteHeader.module.css";

const SECTIONS = ["aplicativo", "trabalhar", "empresas", "como", "duvidas"];

export default function SiteHeader() {
  const [spot, setSpot] = useState(null); // { x, w, on, slide }
  const [menu, setMenu] = useState(false);
  const aim = (e) => {
    const { offsetLeft: x, offsetWidth: w } = e.currentTarget;
    setSpot((s) => ({ x, w, on: true, slide: !!s?.on })); // chegando de fora, nasce no lugar
  };
  const leave = () => setSpot((s) => s && { ...s, on: false });
  const point = { onPointerEnter: (e) => e.pointerType === "mouse" && aim(e), onFocus: (e) => e.currentTarget.matches(":focus-visible") && aim(e), onBlur: leave };

  return (
    <header className={styles.header}>
      <a href="/" className={styles.brand}>
        <BrandMark state="join" />
        <span className={styles.name}>ponto união</span>
      </a>
      <nav className={styles.nav} aria-label="Principal" onPointerLeave={leave}>
        <span aria-hidden="true" className={`${styles.spot} ${spot?.on ? styles.on : ""} ${spot?.slide ? styles.slide : ""}`} style={spot && { transform: `translateX(${spot.x}px)`, width: spot.w }}><i /></span>
        {linksOf(SECTIONS).map(([href, name]) => <a key={href} href={href} {...point} className={`${styles.link} ${styles.section}`}>{name}</a>)}
        <a href="/entrar" {...point} className={`${styles.link} ${styles.enter}`}>{SITE.menu.entrar}</a>
        <span onPointerEnter={leave}><Button variant="secondary" href="/entrar" className={styles.cta}>{SITE.menu.criar}</Button></span>
      </nav>
      <button type="button" className={`${styles.toggle} ${menu ? styles.opened : ""}`} aria-expanded={menu} aria-controls="menu-do-site" aria-label={menu ? "Fechar menu" : "Abrir menu"} onClick={() => setMenu(!menu)}><i /><i /><i /></button>
      <SiteMenu open={menu} onClose={() => setMenu(false)} />
    </header>
  );
}
