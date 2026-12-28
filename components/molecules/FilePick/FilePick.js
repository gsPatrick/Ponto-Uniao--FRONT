"use client";
/** Escolhe um documento em PDF ou foto. value é { name, size, file, src? }; src só existe em foto.
 * sent: já está com a equipe. busy: enviando. hold: a pessoa quis seguir antes de terminar. fault e onRetry: o envio falhou. */
import { useId, useState } from "react";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Icon from "@/components/atoms/Icon/Icon";
import { ACCEPT, fileError, fileSize } from "@/lib/file";
import { readPhoto } from "@/lib/photo";
import styles from "./FilePick.module.css";

export default function FilePick({ label, accept = ACCEPT, hint, value, onPick, missing, sent, busy, hold, fault, onRetry, retryName = "Tentar de novo" }) {
  const id = useId();
  const [error, setError] = useState("");
  const [over, setOver] = useState(false);
  const read = async (file) => {
    if (!file) return;
    const problem = fileError(file);
    setError(problem);
    if (problem) return;
    try {
      const photo = file.type.startsWith("image/") ? await readPhoto(file) : {};
      onPick({ src: photo.src, name: file.name, size: file.size, file });
    } catch (e) { setError(e.message); }
  };
  const note = error || fault || (missing && !value ? "Falta este documento." : "");
  const said = busy ? (hold ? "Enviando. Espere terminar para seguir." : "Enviando...") : value ? `${value.name}, ${fileSize(value.size)}` : sent ? "Já enviado. Só troque se precisar." : hint;
  return (
    <label className={`${styles.root} ${over ? styles.over : ""} ${note ? styles.bad : ""}`}
      onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget) && setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); read(e.dataTransfer.files[0]); }}>
      <input type="file" accept={accept} className="sr-only" aria-label={label} aria-describedby={id} aria-invalid={!!note || (busy && hold)} onChange={(e) => { read(e.target.files[0]); e.target.value = ""; }} />
      <span className={styles.frame} aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {busy ? <BrandMark state="loading" /> : value?.src ? <img key={value.name} src={value.src} alt="" /> : value ? <span key={value.name} className={styles.pdf}><Icon name="doc" size={34} />{/\.(png|jpe?g|webp|heic)$/i.test(value.name) ? "Foto" : "PDF"}</span> : <BrandMark state={over || sent ? "join" : "empty"} />}
      </span>
      <span className={styles.text}>
        <strong>{label}</strong>
        <span id={id} role={note ? "alert" : busy ? "status" : undefined} className={note ? styles.error : ""}>{note || said}</span>
        {fault && !error && onRetry && <button type="button" className={styles.again} onClick={onRetry}>{retryName}</button>}
      </span>
      <span className={styles.pick} aria-hidden="true"><Icon name={value || sent ? "turn" : "plus"} size={18} />{value || sent ? "Trocar" : "Escolher"}</span>
    </label>
  );
}
