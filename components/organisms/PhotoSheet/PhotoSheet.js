"use client";
/**
 * PhotoSheet: escolher a foto, enquadrar e salvar.
 * Com `start` ({ photo, crop }), abre direto no ajuste da foto atual.
 */
import { useEffect, useRef, useState } from "react";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import PhotoCropper, { Cut } from "@/components/molecules/PhotoCropper/PhotoCropper";
import Sheet from "@/components/molecules/Sheet/Sheet";
import { cutPhoto, firstCrop, readPhoto } from "@/lib/photo";
import styles from "./PhotoSheet.module.css";

const HOLD = 520;

/** onSave({ photo, crop, image }) devolve false (ou uma promessa de false) se não conseguiu guardar. onRemove, opcional: tira a foto que já está guardada, no segundo toque. */
export default function PhotoSheet({ start, logo = false, onSave, onRemove, onClose }) {
  const [photo, setPhoto] = useState(start?.photo || null);
  const [crop, setCrop] = useState(start?.crop || null);
  const [over, setOver] = useState(false);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("idle");
  const [sure, setSure] = useState(false);
  const file = useRef(null);
  const camera = useRef(null);
  const turnId = useRef(0);

  // A confirmação de remover expira sozinha.
  useEffect(() => {
    if (!sure) return;
    const t = setTimeout(() => setSure(false), 4000);
    return () => clearTimeout(t);
  }, [sure]);

  const take = async (f) => {
    if (!f) return;
    const id = ++turnId.current;
    setError("");
    setReading(true);
    try {
      const next = await readPhoto(f);
      if (id !== turnId.current) return;
      setCrop(firstCrop(next));
      setPhoto(next);
    } catch (e) {
      if (id === turnId.current) setError(e.message);
    }
    if (id === turnId.current) setReading(false);
  };
  // Limpar o valor deixa escolher o mesmo arquivo de novo.
  const picked = (e) => { take(e.target.files[0]); e.target.value = ""; };
  const save = async (close) => {
    setError("");
    setStatus("loading");
    try {
      if ((await onSave({ photo, crop, image: await cutPhoto(photo, crop) })) === false) throw new Error("Sem espaço neste aparelho para guardar a foto.");
      setStatus("done");
      setTimeout(close, HOLD);
    } catch (e) {
      setStatus("idle");
      setError(e.message || "Não deu para salvar. Tente de novo.");
    }
  };

  const remove = async (close) => {
    if (!sure) return setSure(true);
    setSure(false);
    setError("");
    try { await onRemove(); close(); } catch (e) { setError(e.message || "Não deu para remover. Tente de novo."); }
  };

  return (
    <Sheet title={logo ? (photo ? "Ajustar logo" : "Logo da empresa") : photo ? "Ajustar foto" : "Foto de perfil"} onClose={onClose}>
      {(close) => (
        <div className={`${styles.root} ${over ? styles.over : ""}`}
          onDragOver={(e) => { e.preventDefault(); setOver(true); }}
          onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOver(false); }}
          onDrop={(e) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files[0]); }}>
          <input ref={file} type="file" accept="image/*" hidden onChange={picked} />
          <input ref={camera} type="file" accept="image/*" capture="user" hidden onChange={picked} />
          {photo ? (
            <>
              <PhotoCropper key={photo.src.length} photo={photo} crop={crop} onChange={setCrop} />
              <div className={styles.preview}>
                <span className={styles.big} aria-hidden="true"><Cut photo={photo} crop={crop} /></span>
                <span className={styles.small} aria-hidden="true"><Cut photo={photo} crop={crop} /></span>
                <p>É assim que {logo ? "a logo" : "a sua foto"} vai aparecer.</p>
              </div>
              <Button full status={status} doneLabel={logo ? "Logo salva" : "Foto salva"} onClick={() => save(close)}>{logo ? "Salvar logo" : "Salvar foto"}</Button>
              <button type="button" className={styles.other} onClick={() => file.current.click()}>{logo ? "Escolher outra imagem" : "Escolher outra foto"}</button>
              {onRemove && start?.photo && <button type="button" className={styles.other} disabled={status !== "idle"} onClick={() => remove(close)}>{sure ? "Confirmar remoção" : logo ? "Remover logo" : "Remover foto"}</button>}
            </>
          ) : (
            <>
              <button type="button" className={styles.drop} onClick={() => file.current.click()}>
                <BrandMark key={String(over)} state={reading ? "loading" : over ? "join" : "empty"} />
                <strong>{reading ? "Abrindo a foto" : over ? "Pode soltar" : logo ? "Escolher imagem" : "Escolher foto"}</strong>
                <span className={styles.mouse}>ou arraste uma imagem até aqui</span>
              </button>
              {!logo && <Button full variant="secondary" className={styles.camera} onClick={() => camera.current.click()}>Tirar foto agora</Button>}
              <p className={styles.tip}>{logo ? "Use uma imagem quadrada, com fundo liso." : "Use uma foto só sua, com o rosto de frente e boa luz."}</p>
            </>
          )}
          {error && <p className={styles.error} role="alert">{error}</p>}
        </div>
      )}
    </Sheet>
  );
}
