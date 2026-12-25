"use client";
/**
 * Código de entrada e saída da missão. O QR Code abre em tela cheia, para a
 * pessoa ler com o celular dela; os seis números servem se a câmera falhar.
 */
import { useEffect, useRef, useState } from "react";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import { role, time } from "@/lib/missions";
import { notify } from "@/lib/notify";
import { QR_SIDE, qrPath } from "@/lib/qr";
import styles from "./EntryCode.module.css";

const inside = (m) => m.people.filter((p) => p.status === "presente").length;
const Digits = ({ code }) => <strong className={styles.digits} aria-label={code.split("").join(" ")}>{code.split("").map((c, i) => <span key={i} style={{ "--i": i }}>{c}</span>)}</strong>;

function FullCode({ mission: m, onClose }) {
  const ref = useRef(null);
  const here = inside(m);
  useEffect(() => {
    const el = ref.current;
    if (!el.open) el.showModal();
    // A tela não apaga enquanto alguém lê. Nem todo navegador permite; aí nada muda.
    let lock;
    let gone = false;
    navigator.wakeLock?.request("screen").then((l) => { if (gone) l.release(); else lock = l; }).catch(() => {});
    return () => { gone = true; lock?.release().catch(() => {}); el.close(); };
  }, []);
  return (
    <dialog ref={ref} className={styles.full} aria-label="Código da missão em tela cheia" onCancel={(e) => { e.preventDefault(); e.stopPropagation(); onClose(); }}>
      <button type="button" className={styles.close} aria-label="Fechar" onClick={onClose}><Icon name="close" size={28} /></button>
      <svg className={styles.qr} viewBox={`0 0 ${QR_SIDE} ${QR_SIDE}`} shapeRendering="crispEdges" role="img" aria-label={`QR Code do código ${m.code.split("").join(" ")}`}>
        <rect width={QR_SIDE} height={QR_SIDE} /><path d={qrPath(m.code)} />
      </svg>
      <div className={styles.side}>
        <h2>{role(m.role).name}</h2>
        <p>{m.unit}, {time(m)}</p>
        <p>Leia com o aplicativo ao chegar e ao sair. Se a câmera não abrir, digite os números.</p>
        <Digits code={m.code} />
        {m.people.length > 0 && <p className={styles.here} role="status"><BrandMark key={here} state={here ? "join" : "empty"} />{here ? `${here} de ${m.people.length} na loja` : "Ninguém entrou ainda"}</p>}
      </div>
    </dialog>
  );
}

export default function EntryCode({ mission: m }) {
  const [open, setOpen] = useState(false);
  const copy = async () => { try { await navigator.clipboard.writeText(m.code); notify("Código copiado."); } catch { notify("Não deu para copiar. Anote o código."); } };
  return (
    <div className={styles.code}>
      <p>Código de entrada e saída</p>
      <div><Digits code={m.code} /><button type="button" onClick={copy}>Copiar</button></div>
      <Button full onClick={() => setOpen(true)}><Icon name="qr" />Mostrar QR Code</Button>
      <p className={styles.small}>Mostre só a quem chegou para trabalhar.</p>
      {open && <FullCode mission={m} onClose={() => setOpen(false)} />}
    </div>
  );
}
