"use client";
/** Câmera dentro do quadro da selfie. Conta 3, 2, 1 e fotografa. Desliga ao sair. */
import { useEffect, useRef, useState } from "react";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import styles from "./Camera.module.css";

const COUNT = 3;
const TICK = 800;
const WHY = {
  NotAllowedError: "A câmera está bloqueada. Libere no navegador ou escolha uma foto.",
  NotFoundError: "Não achamos uma câmera. Escolha uma foto.",
  NotReadableError: "Outro programa está usando a câmera. Feche e tente de novo.",
};

export default function Camera({ frame, picks, main, onShot, onStop }) {
  const video = useRef(null);
  const [ready, setReady] = useState(false);
  const [left, setLeft] = useState(0);
  const end = useRef();
  end.current = { onShot, onStop };

  useEffect(() => {
    let stream;
    let gone = false;
    navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 960 } } }).then((s) => {
      stream = s;
      if (gone) return s.getTracks().forEach((t) => t.stop());
      video.current.srcObject = s;
    }).catch((e) => !gone && end.current.onStop(WHY[e.name] || "Não deu para abrir a câmera. Escolha uma foto."));
    return () => { gone = true; stream?.getTracks().forEach((t) => t.stop()); };
  }, []);

  useEffect(() => {
    if (!left) return;
    const t = setTimeout(() => {
      if (left > 1) return setLeft(left - 1);
      // Recorta o quadrado do meio, que é o que o círculo mostra.
      const v = video.current;
      const side = Math.min(v.videoWidth, v.videoHeight);
      const el = Object.assign(document.createElement("canvas"), { width: side, height: side });
      el.getContext("2d").drawImage(v, (v.videoWidth - side) / 2, (v.videoHeight - side) / 2, side, side, 0, 0, side, side);
      end.current.onShot({ src: el.toDataURL("image/jpeg", 0.88), w: side, h: side });
    }, TICK);
    return () => clearTimeout(t);
  }, [left]);

  return (
    <>
      <div className={`${frame} ${styles.frame}`}>
        {!ready && <BrandMark state="loading" />}
        <video ref={video} className={`${styles.video} ${ready ? styles.on : ""}`} autoPlay muted playsInline aria-label="Imagem da câmera" onLoadedData={() => setReady(true)} />
        {left > 0 && <span key={left} className={styles.count} role="status">{left}</span>}
      </div>
      <div className={styles.text}>
        <p>{ready ? "Encaixe o rosto no círculo." : "Libere a câmera quando o navegador pedir."}</p>
        <div className={picks}>
          <button type="button" className={main} disabled={!ready || left > 0} onClick={() => setLeft(COUNT)}>{left ? "Fique parado" : "Fotografar"}</button>
          <button type="button" onClick={() => onStop()}>Cancelar</button>
        </div>
      </div>
    </>
  );
}
