"use client";
/** O pagamento manual, para bater o olho: o aviso, e o comprovante com Ver e Baixar já à mão. Abrir fica registrado. */
import { useEffect, useState } from "react";
import { BigFile } from "@/components/admin/AdminPeople/RealFile";
import Problem from "@/components/app/Problem/Problem";
import Avatar from "@/components/atoms/Avatar/Avatar";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import { saveBlob } from "@/components/organisms/DocumentViewer/save";
import useAction from "@/hooks/useAction";
import { LIVE } from "@/lib/api";
import { dayOf, hourOf, proofName } from "@/lib/admin/money";
import { sampleProof } from "@/lib/admin/sampleProof";
import { unitText, waitOf } from "@/lib/admin/queues";
import { brl } from "@/lib/themes";
import { act } from "@/services/act";
import { seeProof } from "@/services/admin/dinheiro";
import styles from "./Proof.module.css";

/** A faixa que diz que este Pix espera a equipe. */
export const Band = ({ r }) => { const w = waitOf(r); return <div className={styles.band}><Icon name="bell" size={24} /><p><strong>Pagamento manual</strong><span>{w.text}</span></p></div>; };

/** O arquivo vem uma vez só: Ver e Baixar usam o mesmo. */
export default function Proof({ r }) {
  const [file, setFile] = useState(null), [url, setUrl] = useState(""), [big, setBig] = useState(false), [job, setJob] = useState("");
  const { run, status, problem } = useAction();
  useEffect(() => { if (!file) return undefined; const u = URL.createObjectURL(file); setUrl(u); return () => URL.revokeObjectURL(u); }, [file]);
  const get = (what) => { setJob(what); return run(async () => {
    let f = file;
    if (!f) { const got = await act("seeProof", seeProof, r.id); f = LIVE ? got : await sampleProof(r); setFile(f); }
    if (what === "ver") setBig(true); else saveBlob(f, proofName(r, f));
  }); };
  if (!r.comprovante) return <div className={`${styles.paper} ${styles.none}`}><Icon name="info" size={28} /><p><strong>Sem comprovante</strong><span>A empresa só avisou que pagou. Procure o valor no extrato do seu banco.</span></p></div>;
  const at = (what) => (job === what ? status : "idle");
  return (
    <div className={styles.paper}>
      <Icon name="doc" size={28} /><p><strong>Comprovante do Pix</strong><span>{r.informadaEm ? `Enviado ${dayOf(r.informadaEm)}, ${hourOf(r.informadaEm)}` : "Enviado pela empresa"}</span></p>
      <div className={styles.acts}><Button variant="secondary" status={at("ver")} onClick={() => get("ver")}><Icon name="eye" size={20} />Ver</Button><Button variant="secondary" status={at("baixar")} onClick={() => get("baixar")}><Icon name="download" size={20} />Baixar</Button></div>
      <Problem problem={problem} onRetry={() => get(job)} />
      {big && url && <BigFile file={file} url={url} name="Comprovante do Pix" onSave={() => saveBlob(file, proofName(r, file))} onClose={() => setBig(false)} />}
    </div>
  );
}
/** Uma recarga manual para conferir: o cartão da fila. */
export function ManualCard({ r, onOpen }) {
  return (
    <li className={styles.card}>
      <Band r={r} />
      <div className={styles.who}><span className={styles.face}><Avatar name={r.nome} /></span><p><strong>{r.nome}</strong><span>{unitText(r.unidade.nome)}</span></p></div>
      <p className={styles.sum}>{brl(r.valor)}</p>
      <Proof r={r} />
      <Button full onClick={onOpen}>Conferir e aprovar</Button>
    </li>
  );
}
