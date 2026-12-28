"use client";
/** Folhas da central: um papel gerado pelo sistema e um pedido sobre os dados. */
import { useId, useState } from "react";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import Chips from "@/components/molecules/Chips/Chips";
import Sheet from "@/components/molecules/Sheet/Sheet";
import DocumentViewer from "@/components/organisms/DocumentViewer/DocumentViewer";
import useSettings from "@/hooks/useSettings";
import { LIVE } from "@/lib/api";
import { addDays, today } from "@/lib/missions";
import { notify } from "@/lib/notify";
import Problem from "@/components/app/Problem/Problem";
import useAction from "@/hooks/useAction";
import { mustSave } from "@/services/account";
import { act } from "@/services/act";
import styles from "./DataCenter.module.css";
import { useConfig } from "@/services/config";
import { AJUDA } from "@/lib/config/ajuda";

/** Nome de um pedido guardado: o do dia em que foi feito. Outras telas também gravam ali, com tipos que não são da lista. */
export const askName = (p, asks) => p.assunto || asks.find((a) => a.id === p.tipo)?.name || AJUDA.lgpd.pedidos.find((a) => a.id === p.tipo)?.name || (p.tipo === "seguro" ? "Seguro de acidentes" : "Pedido");
/** Prazo da lei para a resposta completa, guardado no pedido. O que não tem usa o de agora. */
export const dueOf = (p, days) => p.prazo || addDays(p.data, days);

export function PaperSheet({ item, onClose }) {
  const [pages] = useState(item.make);
  return (
    <Sheet title={item.name} wide onClose={onClose}>
      <DocumentViewer pages={pages} pdf={item.pdf} name={item.file ?? item.id} status={<><BrandMark state="join" />{item.status || "Emitido"}</>} details={item.details}>
        {item.extra?.map(({ name, ...rest }) => <Button key={name} full variant="quiet" {...(rest.href && { as: "a", target: "_blank", rel: "noopener" })} {...rest}>{name}</Button>)}
        {!LIVE && <p className={styles.soft}>Documento de exemplo, sem valor.</p>}
      </DocumentViewer>
    </Sheet>
  );
}

export function RequestSheet({ kind, onClose }) {
  const { lgpd, limites } = useConfig(), max = limites.pedidoDosDados;
  const id = useId();
  const [, , store] = useSettings();
  const { run, status, problem } = useAction();
  const [type, setType] = useState(kind);
  const [text, setText] = useState("");
  const [tried, setTried] = useState(false);
  const ask = () => mustSave(store.save({ pedidos: [{ id: Date.now(), tipo: type, assunto: lgpd.pedidos.find((a) => a.id === type)?.name, texto: text.trim(), data: today(), prazo: addDays(today(), limites.prazoDosDados) }, ...store.get().pedidos] }));
  const send = async (close) => { setTried(true); if (type && await run(() => act("askData", ask))) { notify("Pedido registrado."); close(); } };
  return (
    <Sheet title="Pedido sobre os dados" onClose={onClose}>
      {(close) => (
        <form className={styles.form} onSubmit={(e) => { e.preventDefault(); send(close); }}>
          <div className={styles.field}><h3>O que você quer?</h3><Chips label="Tipo de pedido" options={lgpd.pedidos.map((a) => [a.id, a.name])} value={type} onChange={setType} />{tried && !type && <p className={styles.bad} role="alert">Escolha o que você quer.</p>}</div>
          <div className={styles.field}><label htmlFor={id}>Quer explicar melhor?</label><textarea id={id} rows={4} maxLength={max} value={text} onChange={(e) => setText(e.target.value)} /></div>
          <Problem problem={problem} onRetry={() => send(close)} />
          <Button full type="submit" status={status} aria-disabled={!type}>Registrar pedido</Button>
          {!LIVE && <p className={styles.soft}>Demonstração: o pedido fica salvo neste aparelho e ninguém recebe ainda.</p>}
        </form>
      )}
    </Sheet>
  );
}
