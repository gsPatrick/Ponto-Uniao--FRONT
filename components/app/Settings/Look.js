"use client";
/**
 * Look: o tópico Personalização. Cada opção é uma miniatura da tela e a
 * escolhida recebe o ponto no U. Tudo vale na hora.
 * Computador escolhe o menu lateral; celular escolhe o menu de baixo.
 */
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import { useShell } from "@/components/app/AppShell/AppShell";
import styles from "./Look.module.css";

const THEMES = [
  { id: "encontro", name: "Claro", text: "Bom para o dia." },
  { id: "tarde", name: "Escuro", text: "Descansa a vista." },
  { id: "auto", name: "Automático", text: "Segue o aparelho." },
];
const MENUS = [
  { id: "aberto", name: "Sempre aberto", text: "Ícones e nomes." },
  { id: "recolhido", name: "Recolhido", text: "Só ícones. A aba expande." },
  { id: "escondido", name: "Escondido", text: "A aba no canto traz de volta." },
];
const BARS = [
  { id: "fixo", name: "Fixo", text: "Ícones e nomes." },
  { id: "icones", name: "Só ícones", text: "Ocupa menos espaço." },
  { id: "some", name: "Some ao rolar", text: "Volta quando você sobe." },
];
const SIZES = [
  { id: "normal", name: "Normal", text: "O tamanho padrão." },
  { id: "grande", name: "Grande", text: "Um pouco maior." },
  { id: "maior", name: "Maior", text: "Mais fácil de ler." },
];

/** Miniatura do computador: menu ao lado. */
const Desk = ({ theme, menu = "aberto" }) => (
  <span className={`${styles.mini} ${styles[menu]}`} data-theme={theme}>
    <span className={styles.rail}><i /><i /><i /><i /></span>
    <span className={styles.content}><b /><span className={styles.hero} /><span className={styles.pair}><i /><i /></span></span>
  </span>
);
/** Miniatura do celular: menu embaixo. */
const Phone = ({ theme, bar = "fixo" }) => (
  <span className={`${styles.mini} ${styles[bar]}`} data-theme={theme}>
    <span className={styles.phone}><b /><span className={styles.hero} /><span className={styles.pair}><i /><i /></span></span>
    <span className={styles.bar}>{[0, 1, 2, 3].map((i) => <span key={i}><i /><em /></span>)}</span>
  </span>
);
/** A mesma miniatura no formato do aparelho em que a pessoa está. */
const Screen = ({ theme }) => (
  <><span className={styles.desk}><Desk theme={theme} /></span><span className={styles.hand}><Phone theme={theme} /></span></>
);

function Options({ name, title, options, value, onChange, className = "", mini }) {
  return (
    <fieldset className={`${styles.group} ${className}`}>
      <legend className={styles.legend}>{title}</legend>
      <div className={styles.options}>
        {options.map((o) => (
          <label key={o.id} className={`${styles.option} ${value === o.id ? styles.on : ""}`}>
            <input type="radio" className="sr-only" name={name} value={o.id} checked={value === o.id}
              onChange={(e) => onChange(o.id, { currentTarget: e.currentTarget.closest("label") })} />
            <span className={styles.stage} aria-hidden="true">{mini(o.id)}</span>
            <span className={styles.caption}>
              <span><strong>{o.name}</strong>{o.text}</span>
              <BrandMark key={String(value === o.id)} state={value === o.id ? "join" : "empty"} />
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export default function Look() {
  const { theme, themeChoice, setTheme, prefs, setPref } = useShell();
  return (
    <div className={styles.look}>
      <Options name="tema" title="Tema" options={THEMES} value={themeChoice} onChange={setTheme}
        mini={(id) => (id === "auto" ? <><Screen theme="encontro" /><span className={styles.half}><Screen theme="tarde" /></span></> : <Screen theme={id} />)} />
      <Options name="menu" title="Menu lateral" className={styles.desk} options={MENUS} value={prefs.menu}
        onChange={(id) => setPref("menu", id)} mini={(id) => <Desk theme={theme} menu={id} />} />
      <Options name="barra" title="Menu de baixo" className={styles.hand} options={BARS} value={prefs.barra}
        onChange={(id) => setPref("barra", id)} mini={(id) => <Phone theme={theme} bar={id} />} />
      <Options name="texto" title="Tamanho do texto" options={SIZES} value={prefs.texto}
        onChange={(id) => setPref("texto", id)} mini={(id) => <span className={`${styles.type} ${styles[id]}`}>Aa</span>} />
    </div>
  );
}
