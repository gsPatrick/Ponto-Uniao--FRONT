"use client";
/** DocumentSheet: ver, baixar e enviar um documento, na área do autônomo ou da empresa. */
import { useRef, useState } from "react";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import Sheet from "@/components/molecules/Sheet/Sheet";
import DocumentViewer from "@/components/organisms/DocumentViewer/DocumentViewer";
import useSettings from "@/hooks/useSettings";
import { ACCEPT, fileError, fileSize } from "@/lib/file";
import { shortDate, today } from "@/lib/missions";
import samples from "@/lib/samples";
import Problem from "@/components/app/Problem/Problem";
import useAction from "@/hooks/useAction";
import { mustSave } from "@/services/account";
import { act } from "@/services/act";
import styles from "./DocumentSheet.module.css";

export const STATE = { ok: "Aprovado", analise: "Em análise", falta: "Opcional, ainda não enviado" };
/** Arquivos escolhidos: só na memória, porque documento não deve ficar salvo no navegador. */
const files = new Map();
export const sentFile = (id) => files.get(id);

export default function DocumentSheet({ item, name, onClose }) {
  const [, , store] = useSettings();
  const { run, status, problem } = useAction();
  const last = useRef(null); // para tentar de novo sem escolher outra vez
  const [state, setState] = useState(item.state);
  const [sent, setSent] = useState(() => files.get(item.id));
  const [error, setError] = useState("");
  const input = useRef(null);
  // Já enviado ou aprovado também pode ser trocado: volta para análise.
  const send = async (f) => {
    if (!f) return;
    const bad = fileError(f);
    setError(bad);
    if (bad) return;
    last.current = f;
    const save = () => mustSave(store.save({ documentos: { ...store.get().documentos, [item.id]: "analise" } }));
    if (!(await run(() => act(state === "falta" ? "sendDocument" : "replaceDocument", save, f)))) return;
    files.set(item.id, f);
    setSent(f);
    setState("analise");
  };
  const shows = state === "ok" || sent;
  return (
    <Sheet title={item.name} wide={!!shows} onClose={onClose}>
      <input ref={input} type="file" accept={ACCEPT} className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(e) => { send(e.target.files[0]); e.target.value = ""; }} />
      {shows ? (
        <DocumentViewer key={sent ? sent.name + sent.lastModified : item.id} file={sent} pages={sent ? null : samples(item, name)} name={item.id}
          status={<><BrandMark state={state === "ok" ? "join" : "loading"} />{STATE[state]}</>}
          details={sent ? [["Arquivo", sent.name], ["Tamanho", fileSize(sent.size)], ["Escolhido em", shortDate(today())]] : item.details}>
          <Problem problem={problem} onRetry={() => send(last.current)} />
          <Button full variant="quiet" status={status} onClick={() => input.current.click()}>Enviar outro</Button>
          {error && <p role="alert" className={styles.error}>{error}</p>}
          <p className={styles.note}>{sent ? "Demonstração: o arquivo não sai deste aparelho e some ao recarregar a página." : "Documento de exemplo, sem valor."}</p>
        </DocumentViewer>
      ) : (
        <>
          <div className={styles.doc}><BrandMark key={state} state={state === "analise" ? "loading" : "empty"} /><p>{STATE[state]}</p></div>
          <p>{item.text}</p>
          <Problem problem={problem} onRetry={() => send(last.current)} />
          <Button full status={status} onClick={() => input.current.click()}>{state === "falta" ? "Enviar documento" : "Enviar outro"}</Button>
          {error && <p role="alert" className={styles.error}>{error}</p>}
          <p className={styles.note}>JPG, PNG ou PDF de até 10 MB. Demonstração: o arquivo não sai deste aparelho e some ao recarregar a página.</p>
        </>
      )}
    </Sheet>
  );
}
