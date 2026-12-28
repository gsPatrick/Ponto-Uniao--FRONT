"use client";
/** DocumentSheet: ver, baixar e enviar um documento, na área do autônomo ou da empresa. */
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import { useShell } from "@/components/app/AppShell/AppShell";
import Sheet from "@/components/molecules/Sheet/Sheet";
import DocumentViewer from "@/components/organisms/DocumentViewer/DocumentViewer";
import useSettings from "@/hooks/useSettings";
import { LIVE } from "@/lib/api";
import { ACCEPT, fileError, fileSize, upTo } from "@/lib/file";
import { shortDate, today } from "@/lib/missions";
import samples from "@/lib/samples";
import { docNow, STATE } from "@/components/app/ExtraDoc/docs";
import Problem from "@/components/app/Problem/Problem";
import useAction from "@/hooks/useAction";
import { act } from "@/services/act";
import { sendDocument } from "@/services/documents";
import { openPapers } from "@/services/live/documentos";
import styles from "./DocumentSheet.module.css";

/** O que muda ao trocar um documento que já vale. Quem lê precisa saber antes de escolher o arquivo. */
export const SWAP = {
  autonomo: "Este documento já foi aprovado. O novo volta para análise e, até a resposta, você não faz reserva nova em missão que pede este documento. As reservas que você já tem continuam.",
  empresa: "Este documento já foi aprovado. O novo volta para análise e, até a resposta, a empresa fica sem este documento aprovado. As missões já publicadas continuam.",
};
/** Arquivos escolhidos: só na memória, porque documento não deve ficar salvo no navegador. */
const files = new Map();
export const sentFile = (id) => files.get(id);

/** Com a API, o documento guardado é o de verdade: [{ name, src, file }], vazio enquanto não chega. */
function usePapers(id, onFail) {
  const [pages, setPages] = useState([]);
  useEffect(() => {
    if (!id) return;
    let on = true, made = [];
    openPapers(id).then((list) => { if (on) { made = list.map((p) => ({ ...p, src: URL.createObjectURL(p.file) })); setPages(made); } }).catch((e) => on && onFail(e.message));
    return () => { on = false; made.forEach((p) => URL.revokeObjectURL(p.src)); };
  }, [id, onFail]);
  return pages;
}

export default function DocumentSheet({ item, name, onClose }) {
  const { area } = useShell();
  const [settings, , store] = useSettings();
  const { run, status, problem } = useAction();
  const asked = settings.docPedido?.doc === item.id ? settings.docPedido : null; // a equipe pediu este
  const last = useRef(null); // para tentar de novo sem escolher outra vez
  const [state, setState] = useState(item.state);
  const [sent, setSent] = useState(() => files.get(item.id));
  const [error, setError] = useState("");
  const input = useRef(null);
  const [asking, setAsking] = useState(false); // lendo o aviso de quem vai trocar um aprovado
  // Já enviado ou aprovado também pode ser trocado: volta para análise.
  const send = async (f) => {
    if (!f) return;
    const bad = fileError(f);
    setError(bad);
    if (bad) return;
    last.current = f;
    const { [item.id]: _, ...refused } = store.get().recusados;
    const save = () => sendDocument(item.id, f, () => store.save({ documentos: { ...store.get().documentos, [item.id]: "analise" }, recusados: refused, ...(asked && { docPedido: { ...asked, situacao: "analise", recusado: false, arquivo: f.name || "Foto", enviado: today() } }), ...(state === "ok" && { trocados: { ...store.get().trocados, [item.id]: today() } }) }), ["ok", "analise"].includes(state)); // sem avisar que é troca, a API recusa
    if (!(await run(() => act(state === "falta" ? "sendDocument" : "replaceDocument", save)))) return;
    files.set(item.id, f);
    setSent(f);
    setState("analise");
    setAsking(false);
  };
  const kept = LIVE && !sent && ["ok", "analise"].includes(state); // guardado na API: em análise a pessoa também vê o que enviou
  const papers = usePapers(kept ? item.id : "", setError);
  const shows = state === "ok" || sent || kept;
  const blocked = asked?.suporte; // só a equipe resolve
  const why = state === "ok" && settings.recusados[item.id]; // a troca não serviu, e o de antes voltou a valer
  return (
    <Sheet title={item.name} wide={!!shows} onClose={onClose}>
      <input ref={input} type="file" accept={ACCEPT} className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(e) => { send(e.target.files[0]); e.target.value = ""; }} />
      {shows ? (
        <DocumentViewer key={sent ? sent.name + sent.lastModified : item.id} file={sent} pages={sent ? null : LIVE ? papers : samples(item, name)} name={item.id}
          status={<><BrandMark state={state === "ok" ? "join" : "loading"} />{STATE[state]}</>}
          details={sent ? [["Arquivo", sent.name], ["Tamanho", fileSize(sent.size)], ["Escolhido em", shortDate(today())]] : item.details ?? []}>
          <Problem problem={problem} onRetry={() => send(last.current)} />
          {why && !asking && <p className={styles.warn}><strong>O arquivo novo não foi aceito.</strong> {why} O documento que já estava aprovado voltou a valer.</p>}
          {asking && <p role="alert" className={styles.warn}>{SWAP[area]}</p>}
          <Button full variant="quiet" status={status} onClick={() => (state === "ok" && !asking ? setAsking(true) : input.current.click())}>{asking ? "Escolher o novo arquivo" : "Enviar outro"}</Button>
          {asking && <button type="button" className={styles.keep} onClick={() => setAsking(false)}>Manter o aprovado</button>}
          {error && <p role="alert" className={styles.error}>{error}</p>}
          {!LIVE && <p className={styles.note}>{sent ? "Demonstração: o arquivo não sai deste aparelho e some ao recarregar a página." : "Documento de exemplo, sem valor."}</p>}
        </DocumentViewer>
      ) : (
        <>
          <div className={styles.doc}><BrandMark key={state} state={state === "analise" ? "loading" : "empty"} /><p>{state === "falta" ? docNow(item.id, state, asked).text : STATE[state]}</p></div>
          <p>{state === "falta" && asked ? asked.motivo : item.text}</p>
          <Problem problem={problem} onRetry={() => send(last.current)} />
          {blocked ? <Button full as={Link} href={`/${area}/configuracoes?topico=ajuda`}>Falar com o suporte</Button> : <Button full status={status} onClick={() => input.current.click()}>{state === "falta" ? "Enviar documento" : "Enviar outro"}</Button>}
          {error && <p role="alert" className={styles.error}>{error}</p>}
          {!blocked && <p className={styles.note}>JPG, PNG ou PDF de {upTo()}.{!LIVE && " Demonstração: o arquivo não sai deste aparelho e some ao recarregar a página."}</p>}
        </>
      )}
    </Sheet>
  );
}
