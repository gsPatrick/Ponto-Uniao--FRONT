"use client";
/** Guarda, abre e apaga um arquivo de teste, e diz se deu certo. */
import { useState } from "react";
import Button from "@/components/atoms/Button/Button";
import Problem from "@/components/app/Problem/Problem";
import useAction from "@/hooks/useAction";
import { act } from "@/services/act";
import { testStorage } from "@/services/admin/armazenamento";
import styles from "./Space.module.css";

export default function TestStorage() {
  const { status, run, problem } = useAction(), [result, setResult] = useState(null);
  const test = () => { setResult(null); run(async () => setResult(await act("testStorage", testStorage))); };
  return (
    <>
      <div className={styles.test}>
        <Button variant="secondary" loading={status === "loading"} onClick={test}>Testar agora</Button>
        <p role="status">{status === "loading" ? "Guardando e abrindo um arquivo de teste..." : result ? result.texto : "Guarda, abre e apaga um arquivo de teste."}</p>
      </div>
      <Problem problem={problem} />
    </>
  );
}
