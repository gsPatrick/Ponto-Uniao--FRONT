"use client";
/** ExtraDoc: o documento que falta, no alto de Documentos. Diz por que, até quando, e recebe o arquivo. */
import { useState } from "react";
import Link from "next/link";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import FilePick from "@/components/molecules/FilePick/FilePick";
import PhotoPick from "@/components/molecules/PhotoPick/PhotoPick";
import useSettings from "@/hooks/useSettings";
import { LIVE } from "@/lib/api";
import { shortDate, today } from "@/lib/missions";
import { notify } from "@/lib/notify";
import { docOf, inReview } from "./docs";
import Problem from "@/components/app/Problem/Problem";
import useAction from "@/hooks/useAction";
import { act } from "@/services/act";
import { sendDocument } from "@/services/documents";
import styles from "./ExtraDoc.module.css";

export default function ExtraDoc({ area }) {
  const [{ docPedido: ask, documentos }, , store] = useSettings();
  const [file, setFile] = useState(null);
  const [tried, setTried] = useState(false);
  const { run, status, problem, clear } = useAction();
  if (!ask) return null;
  const doc = docOf(area, ask.doc);
  const sent = inReview(ask);
  const late = !!ask.ate && ask.ate < today();
  // Só a situação fica guardada. O arquivo não vai para o navegador.
  const mark = (state, docPedido) => store.save({ docPedido, documentos: { ...documentos, [ask.doc]: state } });
  const refused = !sent && ask.recusado;
  const pick = (f) => { setFile(f); clear(); };
  // O arquivo escolhido continua no lugar se o envio falhar.
  const send = async () => {
    setTried(true);
    if (!file || !(await run(() => act("sendDocument", sendDocument, ask.doc, file, () => mark("analise", { ...ask, situacao: "analise", recusado: false, arquivo: file.name || "Foto", enviado: today() }))))) return;
    setFile(null);
    setTried(false);
    notify("Documento enviado para análise.");
  };
  return (
    <section id="pedido" className={`${styles.root} ${sent ? styles.sent : ""}`}>
      <div className={styles.lead}>
        <BrandMark key={`${sent}${status}`} state={sent || status === "loading" ? "loading" : "empty"} />
        <div role="status">
          <h2>{sent ? "Documento em análise" : ask.suporte ? "Documento não aceito" : refused ? "Precisamos de outro envio" : "Precisamos de um documento"}</h2>
          <p>{sent ? `${doc.name}, enviado em ${shortDate(ask.enviado)}. Você não precisa fazer nada agora.` : refused ? `${doc.name}${ask.enviado ? `, enviado em ${shortDate(ask.enviado)},` : ""} não foi aceito.` : ask.motivo}</p>
          {refused && <p>{!ask.suporte && <strong>Motivo: </strong>}{ask.motivo}</p>}
          {!sent && !ask.suporte && ask.ate && <p className={styles.until}>{late ? `O prazo terminou em ${shortDate(ask.ate)}. Envie assim que puder.` : `Envie até ${shortDate(ask.ate)}.`}</p>}
        </div>
      </div>
      {sent ? !LIVE && (
        <div className={styles.side}>
          <p className={styles.soft}>Demonstração: ninguém analisa ainda. Veja como fica depois.</p>
          <div className={styles.acts}>
            <Button variant="secondary" onClick={() => { mark("ok", null); notify("Documento aprovado."); }}>Aprovar</Button>
            <Button variant="quiet" onClick={() => { store.save({ docPedido: { ...ask, situacao: "", recusado: true, motivo: "A imagem enviada não estava legível." } }); notify("Outro envio foi pedido."); }}>Pedir outro</Button>
          </div>
        </div>
      ) : ask.suporte ? (
        <div className={styles.only}><Button full as={Link} href={`/${area}/configuracoes?topico=ajuda`}>Falar com o suporte</Button></div>
      ) : (
        <form className={styles.side} noValidate onSubmit={(e) => { e.preventDefault(); send(); }}>
          {doc.photo ? <PhotoPick label={doc.name} hint={doc.hint} value={file} onPick={pick} camera="user" round missing={tried} />
            : <FilePick label={doc.name} hint={doc.hint} value={file} onPick={pick} missing={tried} />}
          <Problem problem={problem} onRetry={send} />
          <Button full type="submit" status={status}>{status === "loading" ? "Enviando" : "Enviar para análise"}</Button>
          {!LIVE && <p className={styles.soft}>Demonstração: o arquivo não sai deste aparelho e some ao recarregar a página.</p>}
        </form>
      )}
    </section>
  );
}
