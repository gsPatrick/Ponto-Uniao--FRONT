"use client";
/** Peças que todas as telas do painel usam: abas, filtros, cartões de número, dados em linhas, situação e o que vai acontecer. */
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import Counter from "@/components/atoms/Counter/Counter";
import Select from "@/components/atoms/Select/Select";
import Search from "@/components/molecules/Search/Search";
import TextField from "@/components/molecules/TextField/TextField";
import { fit } from "@/lib/bills";
import { brl } from "@/lib/themes";
import styles from "./Kit.module.css";

/** A aba aberta vem do endereço, para o voltar do navegador funcionar. */
export function useTab(tabs) { const now = useSearchParams().get("aba"); return tabs.some((t) => t.id === now) ? now : tabs[0].id; }
/** tabs: [{ id, name, count }]. count é quanto espera pela equipe. */
export function Tabs({ tabs, at, label }) {
  const path = usePathname();
  return (
    <nav className={styles.tabs} aria-label={label}>
      {tabs.map((t) => (
        <Link key={t.id} href={`${path}?aba=${t.id}`} replace scroll={false} aria-current={t.id === at ? "page" : undefined} ref={(el) => { if (el && t.id === at) el.parentElement.scrollLeft = el.offsetLeft - 24; }}>
          {t.name}{t.count > 0 && <b><span className="sr-only">, </span>{t.count}<span className="sr-only"> esperando você</span></b>}
        </Link>
      ))}
    </nav>
  );
}
/** Busca e escolhas em uma linha. picks: [{ label, options, value, onChange }] */
export function Filters({ search, query, onQuery, picks = [] }) {
  return (
    <div className={styles.filters} style={{ "--picks": Math.max(1, picks.length) }}>
      <Search label={search} value={query} onChange={onQuery} />
      {picks.map((p) => <Select key={p.label} {...p} />)}
    </div>
  );
}
export const State = ({ tone, children }) => <span className={`${styles.state} ${styles[tone]}`}>{children}</span>;
/** A letra diminui em valor muito alto, em vez de quebrar. */
export const Money = ({ value, run = true }) => <span className={styles.money} style={fit(value)}>{run ? <Counter value={value} /> : brl(value)}</span>;
/** Cartão de número. dark: o principal da tela, com a marca. late: no celular, vem depois da lista. */
export function Card({ title, dark, mark = "rest", late, children }) {
  return <section className={`${styles.card} ${dark ? styles.dark : ""} ${late ? styles.late : ""}`}>{dark && <BrandMark state={mark} />}<h2>{title}</h2>{children}</section>;
}
export const Deck = ({ children }) => <div className={styles.deck}>{children}</div>;
/** items: [[nome, valor]]; vazio some. */
export function Facts({ items }) {
  const list = items.filter(([, v]) => v || v === 0);
  return list.length > 0 && <dl className={styles.facts}>{list.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>;
}
/** O que muda quando a pessoa confirmar. lines: [nome, antes, depois] ou [nome, valor]. */
export function Effect({ title = "O que vai acontecer", lines = [], children }) {
  return (
    <section className={styles.effect} aria-live="polite">
      <h3>{title}</h3>
      {lines.length > 0 && <dl>{lines.map(([k, a, b]) => <div key={k}><dt>{k}</dt><dd>{b === undefined ? <strong>{a}</strong> : <><span>{a}</span><span className={styles.to}>para</span><strong>{b}</strong></>}</dd></div>)}</dl>}
      {children}
    </section>
  );
}
/** Só aparece depois que deu certo. */
export function Done({ title, text, onClose, children }) {
  return <div className={styles.done} role="status"><BrandMark state="join" /><p className={styles.big}>{title}</p>{text && <p>{text}</p>}{children}<Button full onClick={onClose}>Fechar</Button></div>;
}
/** Barra em partes. parts: [{ name, value, tone }] */
export function Stack({ parts }) {
  const all = parts.reduce((t, p) => t + p.value, 0) || 1;
  return (
    <div className={styles.split}>
      <div className={styles.bar} aria-hidden="true">{parts.map((p) => p.value > 0 && <i key={p.name} className={styles[p.tone]} style={{ width: `${(p.value / all) * 100}%` }} />)}</div>
      <dl>{parts.map((p) => <div key={p.name}><dt><i className={styles[p.tone]} aria-hidden="true" />{p.name}</dt><dd>{brl(p.value)}</dd></div>)}</dl>
    </div>
  );
}
export const Note = ({ children }) => <p className={styles.note}>{children}</p>;
export function Text({ label, hint, value, onChange, max = 400, rows = 3, onPaste }) {
  return (
    <label className={styles.text}><span>{label}</span>{hint && <small>{hint}</small>}
      <textarea rows={rows} maxLength={max} value={value} onPaste={onPaste} onChange={(e) => onChange(e.target.value)} />
      {value.length > max * 0.8 && <small>Restam {max - value.length} letras</small>}
    </label>
  );
}
/** Telas muito largas: a lista à esquerda e os números ao lado, sempre à vista. */
export const Board = ({ side, children }) => <div className={styles.board}><div className={styles.side}>{side}</div><div className={styles.list}>{children}</div></div>;
/** Fica no pé da tela enquanto há algo marcado ou mudado. */
export const Dock = ({ title, text, children }) => <div className={styles.dock} role="status" data-dock><p><strong>{title}</strong>{text}</p><div>{children}</div></div>;
/** Um valor em reais, com vírgula. */
export function Cash({ label, hint, value, onChange, error }) {
  return <TextField tight label={label} hint={hint} inputMode="decimal" autoComplete="off" placeholder="0,00" value={value} onChange={(e) => onChange(e.target.value)} state={error ? "error" : "idle"} error={error} />;
}
/** Um pedaço da folha, com título. */
export const Part = ({ title, children }) => <section className={styles.part}><h3>{title}</h3>{children}</section>;
/** Várias caixas de marcar com um título e um erro. */
export const Marks = ({ title, error, children }) => <fieldset className={styles.fields}><legend>{title}</legend>{children}{error && <p role="alert">{error}</p>}</fieldset>;
