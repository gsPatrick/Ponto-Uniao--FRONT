"use client";
/** Os valores são lidos do CSS na tela, então a página nunca diverge dos tokens. */
import { useEffect, useRef, useState } from "react";
import styles from "./ColorSection.module.css";

const COLORS = [
  { token: "--canvas", name: "Fundo", on: "--ink", use: "A base de toda tela." },
  { token: "--surface", name: "Superfície", on: "--ink", use: "Cartões, campos e painéis." },
  { token: "--surface-2", name: "Apoio", on: "--ink", use: "Trilhos, opções e áreas em repouso." },
  { token: "--ink", name: "Tinta", on: "--canvas", use: "Títulos e texto." },
  { token: "--ink-soft", name: "Tinta leve", on: "--canvas", use: "Texto de apoio e contorno de campo." },
  { token: "--brand", name: "Marca", on: "--on-brand", use: "Item escolhido e ação secundária." },
  { token: "--accent", name: "Ação", on: "--on-accent", use: "O ponto e o botão principal. Só onde há algo a fazer." },
];

const channel = (v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => channel(parseInt(hex.slice(i, i + 2), 16) / 255));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

export default function ColorSection({ theme }) {
  const [values, setValues] = useState({});
  const [open, setOpen] = useState("--accent");
  const [copied, setCopied] = useState(null);
  const timer = useRef();

  useEffect(() => {
    const css = getComputedStyle(document.documentElement);
    const next = {};
    COLORS.forEach((c) => [c.token, c.on].forEach((t) => { next[t] = css.getPropertyValue(t).trim(); }));
    setValues(next);
  }, [theme]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const pick = async (token) => {
    if (open !== token) return setOpen(token);
    try {
      await navigator.clipboard.writeText(values[token]);
      setCopied(token);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(null), 1400);
    } catch {
      setCopied(null);
    }
  };

  return (
    <section className={styles.section}>
      <div className={styles.head}>
        <h2 className={styles.heading}>Cores</h2>
        <p>Toque para abrir uma cor. Toque de novo para copiar o código.</p>
      </div>
      <div className={styles.bar}>
        {COLORS.map((c) => {
          const active = open === c.token;
          const hex = values[c.token];
          const ratio = hex && values[c.on] ? contrast(hex, values[c.on]) : null;
          return (
            <button key={c.token} type="button" aria-expanded={active} onClick={() => pick(c.token)}
              className={`${styles.swatch} ${active ? styles.open : ""}`} style={{ background: `var(${c.token})`, color: `var(${c.on})` }}>
              <span className={styles.name}>{c.name}</span>
              <span className={styles.detail}>
                <span>{c.use}</span>
                <span className={styles.hex}>{copied === c.token ? "Copiado" : hex?.toUpperCase()}</span>
                <span>{ratio && `Contraste do texto: ${ratio.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} para 1`}</span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
