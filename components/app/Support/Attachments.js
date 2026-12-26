"use client";
/** Attachments: os anexos de uma mensagem já enviada. Tocar abre a foto ou o PDF. */
import { useEffect, useState } from "react";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import Sheet from "@/components/molecules/Sheet/Sheet";
import DocumentViewer from "@/components/organisms/DocumentViewer/DocumentViewer";
import { saveBlob } from "@/components/organisms/DocumentViewer/save";
import useSaver from "@/hooks/useSaver";
import { LIVE } from "@/lib/api";
import { fileSize } from "@/lib/file";
import { openAttachment } from "@/services/attachments";
import styles from "./Attach.module.css";

/** undefined: abrindo. null: não está neste aparelho. */
function useFile(item) {
  const [file, setFile] = useState();
  useEffect(() => { let on = true; openAttachment(item).then((f) => on && setFile(f)); return () => { on = false; }; }, [item.id]);
  return file;
}
function Photo({ item, onOpen }) {
  const file = useFile(item);
  const [url, setUrl] = useState("");
  useEffect(() => { if (!file) return; const u = URL.createObjectURL(file); setUrl(u); return () => URL.revokeObjectURL(u); }, [file]);
  if (file === null) return <Chip item={item} onOpen={onOpen} />;
  return <button type="button" className={styles.photo} aria-label={`Abrir ${item.nome}`} onClick={onOpen}>{url && <img src={url} alt="" />}</button>;
}
const Chip = ({ item, onOpen }) => (
  <button type="button" className={styles.chip} onClick={onOpen}><Icon name="doc" size={24} /><span><strong>{item.nome}</strong><small>{[item.tipo === "pdf" && "PDF", fileSize(item.tamanho)].filter(Boolean).join(", ")}</small></span></button>
);
function Viewer({ item, details, onClose }) {
  const file = useFile(item);
  // O Chrome do Android não desenha PDF dentro da página: em vez de um quadro vazio, a pessoa abre no aparelho.
  const plain = item.tipo === "pdf" && typeof navigator !== "undefined" && navigator.pdfViewerEnabled === false;
  const facts = [["Tamanho", fileSize(item.tamanho)], ...details];
  if (file === undefined) return null;
  return (
    <Sheet title={item.nome} wide={!!file && !plain} onClose={onClose}>
      {!file ? <p>{LIVE ? "Não deu para abrir este arquivo. Feche e tente de novo." : "Este arquivo não está mais neste aparelho. Na demonstração, ele some quando os dados do navegador são apagados."}</p>
        : plain ? <div className={styles.plain}><Icon name="doc" size={40} /><p>Este aparelho abre PDF fora do aplicativo.</p><Button full onClick={() => saveBlob(file, file.name)}>Baixar e abrir</Button></div>
          : <DocumentViewer file={file} name={item.id} status="Anexo da conversa" details={facts} />}
    </Sheet>
  );
}
/** details: linhas extras ao lado do arquivo aberto, como [["Enviado por", "Marina"]]. */
export default function Attachments({ items, details = [] }) {
  const [open, setOpen] = useState(null), saver = useSaver(); // economizando internet, a foto vira o nome do arquivo e só baixa no toque
  if (!items?.length) return null;
  const photos = items.filter((x) => x.tipo === "imagem" && !saver), others = items.filter((x) => !photos.includes(x));
  return (
    <div className={styles.sent}>
      {photos.length > 0 && <div className={`${styles.photos} ${photos.length > 1 ? styles.many : ""}`}>{photos.map((x) => <Photo key={x.id} item={x} onOpen={() => setOpen(x)} />)}</div>}
      {others.map((x) => <Chip key={x.id} item={x} onOpen={() => setOpen(x)} />)}
      {/* dentro da folha da conversa: fechar o anexo não fecha a conversa */}
      {open && <div className={styles.layer} onCancel={(e) => e.stopPropagation()} onClick={(e) => e.stopPropagation()}><Viewer item={open} details={details} onClose={() => setOpen(null)} /></div>}
    </div>
  );
}
