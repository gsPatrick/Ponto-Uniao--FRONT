"use client";
/** Criar o código: escolhe e repete. A mesma peça no convite e em Configurações. onDone() depois de guardado. */
import { useEffect, useRef, useState } from "react";
import CodeInput from "@/components/molecules/CodeInput/CodeInput";
import { SIZE, isWeak, setCode } from "@/lib/lock";
import styles from "./Lock.module.css";

const HAND = "(pointer: coarse)";
export default function NewCode({ area, onDone }) {
  const [first, setFirst] = useState(""), [code, setValue] = useState(""), [error, setError] = useState(""), [busy, setBusy] = useState(false), input = useRef(null);
  useEffect(() => { input.current?.focus(); }, [first]);
  const change = async (v) => {
    setValue(v); setError("");
    if (v.length < SIZE) return;
    if (!first) {
      setValue("");
      if (isWeak(v)) return setError("Muito fácil de adivinhar. Escolha outro.");
      return setFirst(v);
    }
    if (v !== first) { setFirst(""); setValue(""); return setError("Os códigos não são iguais. Escolha de novo."); }
    setBusy(true);
    // No celular, pede sempre que sair; no computador, trocar de janela não pode trancar toda hora.
    const ok = await setCode(area, v, window.matchMedia(HAND).matches ? "0" : "5").catch(() => false);
    setBusy(false);
    if (ok) return onDone();
    setFirst(""); setValue(""); setError("Não deu para guardar. Este aparelho está sem espaço livre.");
  };
  return (
    <div className={styles.new}>
      <h3 role="status">{first ? "Repita o código" : `Escolha ${SIZE} números`}</h3>
      <CodeInput key={first ? "de-novo" : "novo"} ref={input} secret length={SIZE} value={code} onChange={change} error={error} busy={busy} done={busy} />
    </div>
  );
}
