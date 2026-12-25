"use client";
/**
 * Escolhe uma foto e mostra como ficou. Na selfie, a câmera abre dentro do
 * quadro, no computador e no celular; no documento, o celular abre a dele.
 * value é { src, w, h }; a foto fica com quem usa o componente.
 * sent: já está com a equipe. busy: enviando. hold: a pessoa quis seguir antes de terminar. fault e onRetry: o envio falhou.
 * round: selfie. flip: o U de cabeça para baixo, para o verso. camera: "user" (frente) ou "environment" (trás).
 */
import { useEffect, useId, useRef, useState } from "react";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Icon from "@/components/atoms/Icon/Icon";
import Camera from "./Camera";
import { readPhoto } from "@/lib/photo";
import styles from "./PhotoPick.module.css";

const MIN = 400; // abaixo disso as letras do documento não ficam legíveis

export default function PhotoPick({ label, hint, value, onPick, camera = "environment", round = false, flip = false, missing, sent, busy: sending, hold, fault, onRetry, retryName = "Tentar de novo" }) {
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const [error, setError] = useState("");
  const [live, setLive] = useState(false);
  // Sem câmera na página (endereço sem https, por exemplo), usa a do aparelho.
  const [inside, setInside] = useState(false);
  const opener = useRef(null);
  useEffect(() => { setInside(round && !!navigator.mediaDevices?.getUserMedia); }, [round]);
  const read = async (file) => {
    if (!file) return;
    setLive(false);
    setBusy(true);
    setError("");
    try {
      const photo = await readPhoto(file);
      if (Math.min(photo.w, photo.h) < MIN) throw new Error("Esta foto é pequena demais. Tire outra mais de perto.");
      onPick(photo);
    } catch (e) { setError(e.message); }
    setBusy(false);
  };
  const input = (capture) => (
    <input type="file" accept="image/*" capture={capture} className="sr-only" aria-describedby={`${id}-n`} aria-invalid={!!note || !!(sending && hold)}
      onChange={(e) => { read(e.target.files[0]); e.target.value = ""; }} />
  );
  const note = error || fault || (missing && !value ? "Falta esta foto." : "");
  const had = value || sent;
  const said = sending ? (hold ? "Enviando. Espere terminar para seguir." : "Enviando...") : sent ? (value ? "Enviada." : "Já enviada. Só troque se precisar.") : hint;
  return (
    <div className={`${styles.root} ${round ? styles.round : ""} ${over ? styles.over : ""} ${note ? styles.bad : ""} ${flip ? styles.flip : ""}`} role="group" aria-label={label}
      onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget) && setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); read(e.dataTransfer.files[0]); }}>
      {live ? (
        <Camera frame={styles.frame} picks={styles.picks} main={styles.main}
          onShot={(photo) => { setLive(false); setError(""); onPick(photo); }}
          onStop={(message) => { setLive(false); setError(message || ""); requestAnimationFrame(() => opener.current?.focus()); }} />
      ) : (<>
      <div className={styles.frame}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {value ? <img key={value.src.length} src={value.src} alt={`${label}, foto escolhida`} draggable={false} /> : <BrandMark key={busy ? "b" : "e"} state={busy || sending ? "loading" : over || sent ? "join" : "empty"} />}
      </div>
      <div className={styles.text}>
        <strong>{label}</strong>
        <p id={`${id}-n`} role={note ? "alert" : sending ? "status" : undefined} className={note ? styles.error : ""}>{note || said}</p>
        {fault && !error && onRetry && <button type="button" className={styles.again} onClick={onRetry}>{retryName}</button>}
        <div className={styles.picks}>
          {inside
            ? <button ref={opener} type="button" className={styles.main} onClick={() => { setError(""); setLive(true); }}><Icon name="camera" size={18} />{had ? "Tirar outra" : "Tirar foto"}</button>
            : <label className={styles.camera}><Icon name="camera" size={18} />Tirar foto{input(camera === "user" ? "user" : "environment")}</label>}
          <label><Icon name={had ? "turn" : "plus"} size={18} />{had ? "Trocar" : "Escolher"}{input()}</label>
        </div>
      </div>
      </>)}
    </div>
  );
}
