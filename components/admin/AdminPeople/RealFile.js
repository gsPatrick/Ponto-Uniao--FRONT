"use client";
/** O arquivo de verdade, na mesma moldura do exemplo. Só com a API ligada. Sem abrir, diz que não abriu: o exemplo nunca entra no lugar. */
import { useEffect, useState } from "react";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import Sheet from "@/components/molecules/Sheet/Sheet";
import DocumentViewer from "@/components/organisms/DocumentViewer/DocumentViewer";
import { saveBlob } from "@/components/organisms/DocumentViewer/save";
import { fileSize } from "@/lib/file";
import { openFile } from "@/services/live/arquivo";
import styles from "./People.module.css";

const isPdf = (file) => file.type === "application/pdf";
/** arquivo: { endereco }. renew(): o arquivo com o endereço de agora, quando o de antes venceu. */
export function useRealFile(arquivo, name, renew) {
  const [state, setState] = useState({}), [turn, setTurn] = useState(0);
  useEffect(() => {
    let on = true, url = "";
    setState({});
    (async () => {
      let file;
      try { file = await openFile(arquivo?.endereco, name); } catch (e) {
        if (e.code !== "nao-existe" || !renew) throw e;
        const again = await renew();
        file = await openFile(again?.endereco, name);
      }
      if (!on) return;
      url = URL.createObjectURL(file); setState({ file, url });
    })().catch((e) => { if (!e.code) console.error(e.name); if (on) setState({ lost: e.code ? e.message : "O arquivo não abriu. Tente de novo." }); });
    return () => { on = false; if (url) URL.revokeObjectURL(url); };
  }, [arquivo?.id, arquivo?.endereco, turn]); // eslint-disable-line react-hooks/exhaustive-deps
  return { ...state, again: () => setTurn((n) => n + 1), broke: () => setState({ lost: "O arquivo chegou com defeito. Tente de novo ou peça outro." }) };
}
/** onSave: põe o botão de baixar embaixo da foto; o leitor de PDF já tem o dele. */
/** Aberto grande. A foto, como hoje; o PDF, no leitor que o site já tem. O Chrome do Android não desenha PDF dentro da página: ele abre no aparelho. */
export function BigFile({ file, url, name, onSave, onClose }) {
  const plain = isPdf(file) && navigator.pdfViewerEnabled === false;
  // eslint-disable-next-line @next/next/no-img-element
  if (!isPdf(file)) return <Sheet title={name} wide onClose={onClose}><img className={`${styles.big} ${onSave ? styles.whole : ""}`} src={url} alt={name} />{onSave && <Button full onClick={onSave}>Baixar</Button>}</Sheet>;
  return (
    <Sheet title={name} wide={!plain} onClose={onClose}>
      {plain ? <div className={styles.plain}><Icon name="doc" size={40} /><p>Este aparelho abre PDF fora do aplicativo.</p><Button full onClick={() => saveBlob(file, file.name)}>Baixar e abrir</Button></div>
        : <DocumentViewer file={file} name="documento" status={name} details={[["Tamanho", fileSize(file.size)]]} />}
    </Sheet>
  );
}
export function RealFrame({ arquivo, name, renew }) {
  const { file, url, lost, again, broke } = useRealFile(arquivo, name, renew), [big, setBig] = useState(false);
  if (lost) return <div className={styles.lost} role="alert"><strong>Este arquivo não abriu</strong><p>{lost}</p><Button variant="secondary" onClick={again}>Tentar de novo</Button></div>;
  if (!file) return <div className={styles.frame} role="status" aria-label={`Abrindo ${name}`} />;
  return (
    <>
      <button type="button" className={styles.frame} onClick={() => setBig(true)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {isPdf(file) ? <strong className={styles.pdf}><Icon name="doc" size={34} />PDF</strong> : <img src={url} alt={name} onError={broke} />}
        <span><Icon name="search" size={20} />Ver grande</span>
      </button>
      {big && <BigFile file={file} url={url} name={name} onClose={() => setBig(false)} />}
    </>
  );
}
