/**
 * AuthPanel: o lado da marca na tela de acesso.
 *
 * Driver:   estado do formulário. progress 0..1 leva o ponto até a beira do U;
 *           joined solta o ponto no lugar.
 * bare:     só cor e marca, para a passagem entre o site e o acesso.
 * onLeave:  sem ele, a logo não é link (aplicativo). Com ele, a logo volta ao site em qualquer etapa; no celular, há também uma seta no início.
 * out:      texto e topo somem enquanto o painel toma a tela.
 * Camadas:  cor (0) · marca (1) · texto e topo (2)
 */
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import ThemeToggle from "@/components/atoms/ThemeToggle/ThemeToggle";
import styles from "./AuthPanel.module.css";

const COPY = {
  inicio: "Seu lugar está aqui.",
  entrar: "Tem lugar para você hoje.",
  cadastro: "Seu ponto começa aqui.",
  esqueci: "Perdeu? A gente acha.",
  codigo: "Seis números e pronto.",
  nova: "Senha nova, mesmo lugar.",
  sucesso: "Ponto no lugar.",
};
/** Áreas que já existem. */
const AREA = { autonomo: "Abrir minha área", empresa: "Abrir minha área", cadastro: "Completar cadastro", "cadastro/empresa": "Completar cadastro" };
const START = { esqueci: [-46, 38], cadastro: [-40, 24], nova: [-42, 4] };

/** Sobe em arco, da posição inicial até pairar sobre o U. */
function dotAt(view, p) {
  const [x, y] = START[view] || [-42, 14];
  return [x * (1 - p), y + (-20 - y) * p - 12 * Math.sin(Math.PI * p)];
}

export default function AuthPanel({ view, progress, joined, failed, lean, theme, onTheme, message, onRestart, onEnter, area, onLeave, bare = false, out = false }) {
  const [x, y] = joined ? [0, 0] : dotAt(view, progress);
  const end = view === "sucesso";
  return (
    <aside className={`${styles.panel} ${styles[view]} ${joined ? styles.joined : ""} ${bare ? styles.bare : ""} ${out ? styles.out : ""}`} aria-label="Ponto União">
      <div className={styles.top}>
        {onLeave && view === "inicio" && <a className={styles.back} href="/" onClick={onLeave} aria-label="Voltar ao site"><Icon name="back" /></a>}
        {bare || !onLeave
          ? <span className={styles.brand}><BrandMark /><span>ponto união</span></span>
          : <a className={styles.brand} href="/" onClick={end ? undefined : onLeave} aria-label="Ponto União, voltar ao site"><BrandMark /><span>ponto união</span></a>}
        <ThemeToggle theme={theme} onTheme={onTheme} />
      </div>
      <svg viewBox="0 0 64 64" data-marca className={styles.mark} aria-hidden="true">
        <g key={failed} className={failed ? styles.no : ""}>
          <path className={`${styles.cup} ${lean ? styles.lean : ""}`} d="M14 24v10a18 18 0 0 0 36 0V24" />
        </g>
        <circle className={styles.dot} cx="32" cy="18" r="9" style={{ transform: `translate(${x}px, ${y}px)` }} />
      </svg>
      <div className={styles.copy}>
        <p key={view} className={styles.title} tabIndex={end ? -1 : undefined} ref={end ? (el) => el?.focus({ preventScroll: true }) : undefined}>
          {COPY[view].split(" ").map((w, i) => <span key={i} style={{ "--d": `${180 + i * 60}ms` }}>{w} </span>)}
        </p>
        {end && (
          <div className={styles.end}>
            <p>{message}</p>
            <div className={styles.choices}>
              {AREA[area] && <Button variant="secondary" onClick={() => onEnter(area)}>{AREA[area]}</Button>}
              {!AREA[area] && <Button variant="secondary" onClick={onRestart}>Voltar para o login</Button>}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
