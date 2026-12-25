"use client";
/** Folhas da central: um papel gerado pelo sistema e um pedido sobre os dados. */
import { useId, useState } from "react";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import Chips from "@/components/molecules/Chips/Chips";
import Sheet from "@/components/molecules/Sheet/Sheet";
import DocumentViewer from "@/components/organisms/DocumentViewer/DocumentViewer";
import useSettings from "@/hooks/useSettings";
import { addDays, today } from "@/lib/missions";
import { notify } from "@/lib/notify";
import Problem from "@/components/app/Problem/Problem";
import useAction from "@/hooks/useAction";
import { mustSave } from "@/services/account";
import { act } from "@/services/act";
import styles from "./DataCenter.module.css";

/** Direitos que viram pedido. tile: a frase do cartão; sem ela, só aparece na folha. */
export const ASKS = [
  { id: "acesso", name: "Saber o que vocês têm" },
  { id: "partilha", icon: "user", name: "Saber com quem compartilham", tile: "A lista de empresas que recebem algum dado seu." },
  { id: "apagar", icon: "close", name: "Apagar o que não é preciso", tile: "Dados que não fazem mais falta para o serviço." },
  { id: "levar", icon: "arrow", name: "Levar para outro serviço", tile: "Seus dados em um formato que outro sistema lê." },
  { id: "revisao", icon: "turn", name: "Rever uma decisão automática", tile: "Uma pessoa confere o que o sistema decidiu." },
  { id: "correcao", name: "Corrigir algo que não consigo mudar" },
];

/** Nome de um pedido guardado. Outras telas também gravam ali, com tipos que não são da lista. */
export const askName = (type) => ASKS.find((a) => a.id === type)?.name || (type === "seguro" ? "Seguro de acidentes" : "Pedido");

/** Prazo da lei para a resposta completa. A API manda `prazo` em cada pedido. */
export const ANSWER_DAYS = 15;
export const dueOf = (p) => p.prazo || addDays(p.data, ANSWER_DAYS);

export function PaperSheet({ item, onClose }) {
  const [pages] = useState(item.make);
  return (
    <Sheet title={item.name} wide onClose={onClose}>
      <DocumentViewer pages={pages} name={item.id} status={<><BrandMark state="join" />{item.status || "Emitido"}</>} details={item.details}>
        {item.extra?.map(({ name, ...rest }) => <Button key={name} full variant="quiet" {...(rest.href && { as: "a", target: "_blank", rel: "noopener" })} {...rest}>{name}</Button>)}
        <p className={styles.soft}>Documento de exemplo, sem valor.</p>
      </DocumentViewer>
    </Sheet>
  );
}

export function RequestSheet({ kind, onClose }) {
  const id = useId();
  const [, , store] = useSettings();
  const { run, status, problem } = useAction();
  const [type, setType] = useState(kind);
  const [text, setText] = useState("");
  const ask = () => mustSave(store.save({ pedidos: [{ id: Date.now(), tipo: type, texto: text.trim(), data: today() }, ...store.get().pedidos] }));
  const send = async (close) => { if (type && await run(() => act("askData", ask))) { notify("Pedido registrado."); close(); } };
  return (
    <Sheet title="Pedido sobre os dados" onClose={onClose}>
      {(close) => (
        <form className={styles.form} onSubmit={(e) => { e.preventDefault(); send(close); }}>
          <div className={styles.field}><h3>O que você quer?</h3><Chips label="Tipo de pedido" options={ASKS.map((a) => [a.id, a.name])} value={type} onChange={setType} /></div>
          <div className={styles.field}><label htmlFor={id}>Quer explicar melhor?</label><textarea id={id} rows={4} maxLength={500} value={text} onChange={(e) => setText(e.target.value)} /></div>
          <Problem problem={problem} onRetry={() => send(close)} />
          <Button full type="submit" status={status} disabled={!type}>Registrar pedido</Button>
          <p className={styles.soft}>Demonstração: o pedido fica salvo neste aparelho e ninguém recebe ainda.</p>
        </form>
      )}
    </Sheet>
  );
}
