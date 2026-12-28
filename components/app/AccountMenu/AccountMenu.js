"use client";
/**
 * AccountMenu: a pessoa no pé do menu lateral. Abre para cima com o menu
 * inteiro e para o lado quando ele está recolhido.
 * who: [nome, papel] de quem está usando a conta da empresa. papers: pode abrir Documentos.
 * off: conta desativada, só restam os documentos e a saída.
 * known: os dados deste aparelho já chegaram; antes disso, não mostra o nome do exemplo.
 * wide: menu recolhido, aberto pela aba. O recolhido em si vem do html[data-menu], que já vale antes do React.
 * guide: o endereço que o guia do primeiro acesso mostra aqui.
 * onLeave recebe o elemento de onde a foto parte na animação de saída.
 */
import { useEffect, useRef } from "react";
import Link from "next/link";
import Avatar from "@/components/atoms/Avatar/Avatar";
import Icon from "@/components/atoms/Icon/Icon";
import styles from "./AccountMenu.module.css";

export default function AccountMenu({ name, src, kind, who, papers = true, off, base, active, open, known, wide, guide, onOpen, onLeave, onPoint, onUnpoint }) {
  const root = useRef(null);
  const button = useRef(null);
  const list = useRef(null);
  const admin = kind === "Admin";
  const all = [
    ...(admin ? [] : [kind === "Empresa" ? { icon: "user", name: "Dados da empresa", href: "/empresa/conta" } : { icon: "user", name: "Meus dados", href: "/autonomo/perfil#dados" },
    { id: "papers", icon: "shield", name: "Documentos e dados", href: kind === "Empresa" ? "/empresa/documentos" : "/autonomo/documentos" }]),
    { icon: "look", name: "Personalização", href: `${base}?topico=personalizacao` },
    { icon: "settings", name: "Configurações", href: base },
    { icon: "help", name: "Ajuda", href: `${base}?topico=ajuda` },
  ];
  const items = all.filter((it) => (it.id === "papers" ? papers : !off));

  useEffect(() => {
    if (!open) return;
    const out = (e) => { if (!root.current.contains(e.target)) onOpen(false); };
    const key = (e) => {
      if (e.key === "Escape") { e.stopImmediatePropagation(); onOpen(false); button.current.focus(); return; }
      const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
      if (!step || !root.current.contains(document.activeElement)) return;
      e.preventDefault();
      const all = [...list.current.querySelectorAll("a, button")];
      const i = all.indexOf(document.activeElement);
      all[i < 0 ? (step > 0 ? 0 : all.length - 1) : (i + step + all.length) % all.length].focus();
    };
    document.addEventListener("pointerdown", out);
    window.addEventListener("keydown", key, true);
    return () => { document.removeEventListener("pointerdown", out); window.removeEventListener("keydown", key, true); };
  }, [open, onOpen]);

  return (
    <div ref={root} className={`${styles.root} ${open ? styles.open : ""} ${wide ? styles.wide : ""} ${known ? "" : styles.blank}`}>
      {open && (
        <div ref={list} id="conta" className={styles.menu}>
          {items.map((it, i) => <Link key={it.name} href={it.href} style={{ "--i": items.length - i }} onClick={() => onOpen(false)}><Icon name={it.icon} size={20} />{it.name}</Link>)}
          <button type="button" className={styles.exit} style={{ "--i": 0 }} onClick={() => { onOpen(false); onLeave({ currentTarget: button.current.firstElementChild }); }}><Icon name="exit" size={20} />Sair</button>
        </div>
      )}
      <button ref={button} type="button" data-guia={guide} className={`${styles.person} ${active ? styles.active : ""}`} aria-expanded={open} aria-controls={open ? "conta" : undefined}
        aria-label={known ? `${[name, ...(who || [kind])].filter(Boolean).join(", ")}. Abrir o menu da conta` : "Sua conta"} onClick={() => { onUnpoint(); onOpen(!open); }}
        onMouseEnter={(e) => known && !open && onPoint(e, name)} onMouseLeave={onUnpoint} onBlur={onUnpoint}>
        <Avatar name={name} src={src} className={styles.face} />
        <span className={styles.text} title={[name, ...(who || [])].join(", ")}><strong>{name}</strong>{who ? who.map((t) => <span key={t}> {t}</span>) : <> {kind}</>}</span>
        <span className={styles.arrow}><Icon name="down" size={18} /></span>
      </button>
    </div>
  );
}
