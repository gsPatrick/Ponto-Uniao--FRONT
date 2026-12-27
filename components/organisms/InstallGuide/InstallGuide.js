"use client";
/** Passo a passo para quando o aparelho não instala com um toque. Três passos, um desenho em cada. */
import Button from "@/components/atoms/Button/Button";
import Sheet from "@/components/molecules/Sheet/Sheet";
import { SITE } from "@/lib/siteTexts";
import styles from "./InstallGuide.module.css";

const t = SITE.instalar;

const Dots = () => <svg viewBox="0 0 48 48"><circle cx="24" cy="12" r="4" /><circle cx="24" cy="24" r="4" /><circle cx="24" cy="36" r="4" /></svg>;
const Share = () => <svg viewBox="0 0 48 48" className={styles.line}><path d="M24 29V7M16 14l8-8 8 8M16 20h-5v21h26V20h-5" /></svg>;
const Add = () => <svg viewBox="0 0 48 48" className={styles.line}><rect x="8" y="8" width="32" height="32" rx="8" /><path d="M24 17v14M17 24h14" /></svg>;
const Mark = () => <svg viewBox="4 4 56 56" className={styles.mark}><path d="M14 24v10a18 18 0 0 0 36 0V24" /><circle cx="32" cy="18" r="9" /></svg>;

const ART = { ios: [Share, Add, Mark], android: [Dots, Add, Mark], dentro: [Dots, Share, Mark] };

export default function InstallGuide({ device, ready, copied, onInstall, onCopy, onClose }) {
  const kind = ART[device] ? device : "android";
  return (
    <Sheet title={device === "dentro" ? t.tituloDentro : t.titulo} onClose={onClose}>
      {(close) => (
        <>
          <ol className={styles.steps}>
            {t[kind].map(({ nome, texto }, i) => { const Art = ART[kind][i]; return (
              <li key={i} style={{ "--i": i }}>
                <span className={styles.art} aria-hidden="true"><Art /></span>
                <span><strong>{nome}</strong><span>{texto}</span></span>
              </li>
            ); })}
          </ol>
          {/* O navegador pode liberar o toque único com a folha já aberta. */}
          {ready ? <Button full onClick={() => { close(); onInstall(); }}>Instalar agora</Button>
            : device === "dentro" ? <><Button full onClick={onCopy}>{copied === "sim" ? "Endereço copiado" : "Copiar endereço"}</Button>{copied === "nao" && <p className={styles.note} role="status">Não deu para copiar. O endereço é {window.location.host}.</p>}</>
            : <Button full variant="secondary" onClick={close}>Entendi</Button>}
          {device !== "dentro" && <p className={styles.note}>{t.nota}</p>}
        </>
      )}
    </Sheet>
  );
}
