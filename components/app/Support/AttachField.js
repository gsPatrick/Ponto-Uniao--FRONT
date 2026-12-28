"use client";
/** AttachField: escolher anexos e acompanhar cada um até chegar. Vai dentro do formulário da mensagem. */
import { useId, useRef, useState } from "react";
import Icon from "@/components/atoms/Icon/Icon";
import useMedia from "@/hooks/useMedia";
import { ATTACH_ACCEPT, ATTACH_PHOTOS } from "@/lib/attach";
import { fileSize } from "@/lib/file";
import { ATTACH_MB } from "@/lib/rules";
import styles from "./Attach.module.css";

/** No celular, cada caminho tem o seu botão: o Android nem sempre oferece a câmera em uma lista só. */
const PHONE = [
  { id: "camera", name: "Câmera", icon: "camera", accept: "image/*", capture: "environment" },
  { id: "foto", name: "Fotos", icon: "look", accept: ATTACH_PHOTOS, multiple: true },
  { id: "arquivo", name: "Arquivo", icon: "doc", accept: ATTACH_ACCEPT, multiple: true },
];
const DESK = [{ id: "arquivo", name: "Anexar foto ou PDF", icon: "plus", accept: ATTACH_ACCEPT, multiple: true }];
const say = (x) => (x.state === "lendo" ? "Preparando" : x.state === "enviando" ? `Enviando, ${Math.round(x.progress * 100)}%` : fileSize(x.tamanho));

export default function AttachField({ files, disabled = false }) {
  const id = useId();
  const input = useRef(null);
  const phone = useMedia("(pointer: coarse)");
  const [over, setOver] = useState(false);
  const pick = ({ accept, capture, multiple }) => {
    const el = input.current;
    el.accept = accept;
    el.multiple = !!multiple;
    if (capture) el.setAttribute("capture", capture); else el.removeAttribute("capture");
    el.click();
  };
  const off = disabled || files.full;
  const drop = {
    onDragOver: (e) => { if (e.dataTransfer?.types?.includes("Files")) { e.preventDefault(); setOver(!off); } },
    onDragLeave: (e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOver(false); },
    onDrop: (e) => { if (!e.dataTransfer?.files.length) return; e.preventDefault(); setOver(false); if (!off) files.add(e.dataTransfer.files); },
  };
  return (
    <div className={`${styles.field} ${over ? styles.over : ""}`} role="group" aria-labelledby={id} {...drop}>
      <input ref={input} type="file" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(e) => { files.add(e.target.files); e.target.value = ""; }} />
      <p id={id} className="sr-only">Anexos</p>
      {files.list.length > 0 && (
        <ul className={styles.drafts}>
          {files.list.map((x) => (
            <li key={x.key} className={x.state === "erro" ? styles.bad : ""}>
              <span className={styles.thumb}>{x.url ? <img src={x.url} alt="" /> : <Icon name="doc" size={24} />}</span>
              <span className={styles.what}>
                <strong>{x.nome}</strong>
                {x.state === "erro" ? <small role="alert">{x.error}</small> : <small>{say(x)}</small>}
                {(x.state === "lendo" || x.state === "enviando") && <span className={styles.bar} role="progressbar" aria-label={`Enviando ${x.nome}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(x.progress * 100)}><i style={{ transform: `scaleX(${x.progress})` }} /></span>}
                {x.state === "erro" && !x.refused && <button type="button" className={styles.again} onClick={() => files.retry(x.key)}>Tentar de novo</button>}
              </span>
              <button type="button" className={styles.out} aria-label={`${x.state === "enviando" ? "Cancelar" : "Tirar"} ${x.nome}`} onClick={() => files.remove(x.key)}><Icon name="close" size={20} /></button>
            </li>
          ))}
        </ul>
      )}
      {!files.full && (
        <div className={styles.picks}>
          {(phone ? PHONE : DESK).map((p) => <button key={p.id} type="button" disabled={disabled} onClick={() => pick(p)}><Icon name={p.icon} size={22} />{p.name}</button>)}
        </div>
      )}
      <p className={styles.hint} role={files.note ? "status" : undefined}>{files.note || (files.waiting ? "Espere o anexo chegar para enviar a mensagem." : files.failed ? "Tire o anexo que falhou ou tente de novo para enviar." : `JPG, PNG, WEBP ou PDF, até ${ATTACH_MB} MB cada.`)}</p>
    </div>
  );
}
/** Colar um print no campo de texto também anexa: <textarea onPaste={pasteInto(files)} />. */
export const pasteInto = (files) => (e) => { if (e.clipboardData?.files.length && !files.full) { e.preventDefault(); files.add(e.clipboardData.files); } };
