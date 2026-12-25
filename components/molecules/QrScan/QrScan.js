"use client";
/** Lê um QR Code pela câmera de trás. onRead recebe o texto; a câmera desliga ao sair. */
import { useEffect, useRef, useState } from "react";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import styles from "./QrScan.module.css";

const EVERY = 220;
const WHY = {
  NotAllowedError: "A câmera está bloqueada. Libere no navegador ou digite o código.",
  NotFoundError: "Não achamos uma câmera. Digite o código.",
  NotReadableError: "Outro programa está usando a câmera. Feche e tente de novo.",
};

/** Nem todo navegador lê QR Code sozinho; sem isso, a tela fica só com o código. */
export async function canScan() {
  if (!("BarcodeDetector" in window) || !navigator.mediaDevices?.getUserMedia) return false;
  try { return (await window.BarcodeDetector.getSupportedFormats()).includes("qr_code"); } catch { return false; }
}

export default function QrScan({ onRead, onFail }) {
  const video = useRef(null);
  const [ready, setReady] = useState(false);
  const last = useRef();
  last.current = { onRead, onFail };

  useEffect(() => {
    let stream;
    let timer;
    let gone = false;
    const reader = new window.BarcodeDetector({ formats: ["qr_code"] });
    const look = async () => {
      if (gone) return;
      try {
        const [hit] = video.current.readyState >= 2 ? await reader.detect(video.current) : [];
        if (hit && !gone) return last.current.onRead(hit.rawValue);
      } catch {}
      timer = setTimeout(look, EVERY);
    };
    navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } }).then((s) => {
      stream = s;
      if (gone) return s.getTracks().forEach((t) => t.stop());
      video.current.srcObject = s;
      look();
    }).catch((e) => !gone && last.current.onFail(WHY[e.name] || "Não deu para abrir a câmera. Digite o código."));
    return () => { gone = true; clearTimeout(timer); stream?.getTracks().forEach((t) => t.stop()); };
  }, []);

  return (
    <div className={styles.frame}>
      {!ready && <BrandMark state="loading" title="Abrindo a câmera" />}
      <video ref={video} className={ready ? styles.on : ""} autoPlay muted playsInline aria-label="Imagem da câmera" onLoadedData={() => setReady(true)} />
      {ready && <span className={styles.target} aria-hidden="true"><i /></span>}
    </div>
  );
}
