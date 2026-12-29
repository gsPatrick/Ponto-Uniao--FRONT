"use client";
/** "Já tenho a camiseta": a foto da pessoa usando a dela. A mesma peça na página Camiseta e no primeiro acesso. */
import { useRef, useState } from "react";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import { readPhoto } from "@/lib/photo";
import styles from "./ShirtPhoto.module.css";

/** A primeira pergunta: quem já tem manda a foto, quem não tem pede. */
export const OWN = [{ id: "pedir", name: "Preciso de uma" }, { id: "tenho", name: "Já tenho" }];

/** value: { src, w, h } da foto já reduzida, ou null. */
export default function ShirtPhoto({ value, onChange, tried }) {
  const [reading, setReading] = useState(false), [error, setError] = useState("");
  const file = useRef(null), camera = useRef(null);
  const take = async (e) => {
    const [f] = e.target.files;
    e.target.value = ""; // deixa escolher o mesmo arquivo de novo
    if (!f) return;
    setError(""); setReading(true);
    try { onChange(await readPhoto(f)); } catch (x) { setError(x.message); }
    setReading(false);
  };
  return (
    <div className={styles.root}>
      <input ref={file} type="file" accept="image/*" hidden onChange={take} />
      <input ref={camera} type="file" accept="image/*" capture="user" hidden onChange={take} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {value ? <img key={value.src.length} src={value.src} alt="Sua foto com a camiseta" />
        : <button type="button" className={styles.drop} onClick={() => file.current.click()}><BrandMark state={reading ? "loading" : "empty"} /><strong>{reading ? "Abrindo a foto" : "Escolher foto"}</strong></button>}
      <div className={styles.acts}>
        <Button variant="secondary" onClick={() => camera.current.click()}>{value ? "Tirar outra" : "Tirar foto agora"}</Button>
        {value && <Button variant="secondary" onClick={() => file.current.click()}>Escolher outra</Button>}
      </div>
      <p className={styles.tip}>Vista a camiseta e mostre o rosto e a marca do Ponto União. A nossa equipe confere e responde aqui.</p>
      {(error || (tried && !value && !reading)) && <p className={styles.bad} role="alert">{error || "Envie uma foto usando a camiseta."}</p>}
    </div>
  );
}
