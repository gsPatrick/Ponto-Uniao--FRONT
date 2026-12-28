"use client";
/**
 * SiteLegal: página de texto legal. O conteúdo vem de lib/legal.
 *
 * Ancoragem: índice preso (sticky) ao lado do texto; nenhum pai com overflow
 * Driver:    a seção no alto da tela; o ponto desliza até o item dela
 * Mobile:    o índice vira uma lista que abre e fecha
 */
import { useEffect, useRef, useState } from "react";
import SiteFooter from "@/components/site/SiteFooter/SiteFooter";
import SiteHeader from "@/components/site/SiteHeader/SiteHeader";
import SiteLeave from "@/components/site/SiteLeave/SiteLeave";
import contaPropria from "@/lib/legal/contaPropria";
import { LEGAL_DATE, LEGAL_LINKS, LEGAL_VERSION } from "@/lib/legal/meta";
import privacidade from "@/lib/legal/privacidade";
import termos from "@/lib/legal/termos";
import { useLive } from "@/lib/regras-agora";
import { SITE } from "@/lib/siteTexts";
import { useConfig } from "@/services/config";
import styles from "./SiteLegal.module.css";

/** Destaca as partes entre [[ ]], que ainda precisam ser preenchidas. */
const rich = (text) => text.split(/\[\[(.+?)\]\]/).map((part, i) => (i % 2 ? <mark key={i} className={styles.todo}>{part}</mark> : part));

/** A palavra "marcados" sai com a cor dos trechos que ela explica. */
const marked = (text) => text.split(/\b(marcados)\b/).map((part, i) => (i === 1 ? <mark key={i} className={styles.todo}>{part}</mark> : part));

function Index({ sections, active }) {
  return sections.map((s, i) => (
    <li key={s.id}><a href={`#${s.id}`} aria-current={i === active ? "true" : undefined}>{s.title}</a></li>
  ));
}

const DOCS = { "/termos": termos, "/privacidade": privacidade, "/conta-propria": contaPropria };

export default function SiteLegal({ path }) {
  useLive(); // regra trocada muda o texto e a versão
  const { legal } = useConfig();
  const doc = DOCS[path];
  const [active, setActive] = useState(0);
  const [y, setY] = useState(0);
  const body = useRef(null);
  const list = useRef(null);

  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      const items = [...body.current.querySelectorAll("section")]; // de novo a cada vez: a equipe pode pôr ou tirar um tópico
      const end = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      const passed = items.filter((el) => el.getBoundingClientRect().top < 180).length;
      setActive(end ? items.length - 1 : Math.max(passed - 1, 0));
    };
    const ask = () => { if (!frame) frame = requestAnimationFrame(read); };
    read();
    window.addEventListener("scroll", ask, { passive: true });
    return () => { cancelAnimationFrame(frame); window.removeEventListener("scroll", ask); };
  }, [doc.sections.length]);

  useEffect(() => {
    const item = list.current.querySelectorAll("a")[active];
    if (item) setY(item.offsetTop + item.offsetHeight / 2);
  }, [active, doc.sections.length]);

  return (
    <SiteLeave data-theme="encontro" className={styles.page}>
      <SiteHeader />
      <main className={styles.main}>
        <header className={styles.head}>
          <div className={styles.letterhead} aria-hidden="true"><svg viewBox="0 0 64 64" width="40" height="40"><path d="M14 24v10a18 18 0 0 0 36 0V24" fill="none" stroke="#fff" strokeWidth="12" strokeLinecap="round" /><circle cx="32" cy="18" r="9" fill="#ff6b1a" /></svg>ponto união</div>
          <nav className={styles.docs} aria-label="Textos legais">
            {LEGAL_LINKS.map((l) => <a key={l.href} href={l.href} aria-current={l.href === path ? "page" : undefined}>{l.name}</a>)}
          </nav>
          <h1 className={styles.title}>{doc.title}</h1>
          <p className={styles.lead}>{doc.lead}</p>
          <div className={styles.meta}>
            <p>Versão {LEGAL_VERSION}, de {LEGAL_DATE}</p>
            <button type="button" onClick={() => window.print()}>Imprimir ou salvar em PDF</button>
          </div>
          {legal.minuta && <p className={styles.draft}><strong>{SITE.legais.minuta}</strong> {marked(SITE.legais.texto)}</p>}
        </header>

        <div className={styles.summary}>
          <h2>Em resumo</h2>
          <ul>{doc.summary.map((s, i) => <li key={i}>{s}</li>)}</ul>
        </div>

        <details className={styles.fold}>
          <summary>Nesta página</summary>
          <ol onClick={(e) => { if (e.target.closest("a")) e.currentTarget.parentElement.open = false; }}><Index sections={doc.sections} active={active} /></ol>
        </details>

        <div className={styles.columns}>
          <nav className={styles.index} aria-label="Nesta página">
            <ol ref={list}>
              <li className={styles.rider} aria-hidden="true" style={{ transform: `translateY(${y}px)` }} />
              <Index sections={doc.sections} active={active} />
            </ol>
          </nav>
          <div ref={body} className={styles.body}>
            {doc.sections.map((s) => (
              <section key={s.id} id={s.id}>
                <h2>{s.title}</h2>
                {s.body.map((b, i) => Array.isArray(b)
                  ? <ul key={i}>{b.map((t, k) => <li key={k}>{rich(t)}</li>)}</ul>
                  : <p key={i}>{rich(b)}</p>)}
              </section>
            ))}
          </div>
        </div>
      </main>
      <SiteFooter />
    </SiteLeave>
  );
}
