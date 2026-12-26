"use client";
/** Antes de marcar: os nomes, os valores e a conferência de cada chave trocada. */
import { useRef, useState } from "react";
import Button from "@/components/atoms/Button/Button";
import Checkbox from "@/components/atoms/Checkbox/Checkbox";
import Paged from "@/components/molecules/Paged/Paged";
import Sheet from "@/components/molecules/Sheet/Sheet";
import Problem from "@/components/app/Problem/Problem";
import useAction from "@/hooks/useAction";
import { ago } from "@/lib/admin/queues";
import { sumPix } from "@/lib/admin/pix";
import { plural } from "@/lib/company";
import { notify } from "@/lib/notify";
import { brl } from "@/lib/themes";
import { act } from "@/services/act";
import { payPix } from "@/services/admin/pix";
import styles from "@/components/admin/Kit/Detail.module.css";

export default function PaySheet({ list: now, onDone, onClose }) {
  const [list] = useState(now); // marcados saem da fila; a folha segue com os nomes até fechar
  const [checked, setChecked] = useState({}), [failed, setFailed] = useState(null);
  const { run, status, problem } = useAction(), result = useRef();
  const alerts = list.filter((p) => p.alerta), missing = alerts.filter((p) => checked[p.id] !== p.alerta.trocadaEm).length, one = list.length === 1;
  const confirm = async (close) => {
    if (!(await run(async () => { result.current = await act("payPix", payPix, list.map((p) => p.id), checked); }))) return;
    const { feitos, falhas } = result.current;
    onDone(falhas.map((f) => f.id)); notify(feitos.length === 1 ? "Pix marcado como feito." : `${feitos.length} Pix marcados como feitos.`);
    if (falhas.length) setFailed(falhas); else close();
  };
  return (
    <Sheet title={failed ? "Alguns não foram marcados" : one ? "Você já fez este Pix?" : "Você já fez estes Pix?"} onClose={onClose}>{(close) => (failed ? (
      <><ul className={styles.names}>{failed.map((f) => <li key={f.id}><span><strong>{f.nome}</strong>{f.message}</span></li>)}</ul><Button full onClick={close}>Entendi</Button></>
    ) : (
      <>
        <p className={styles.soft}>Marcar não envia o dinheiro: confirme só o que já saiu do seu banco. {one ? "A pessoa recebe" : "Cada pessoa recebe"} o aviso na hora.</p>
        <div className={styles.total}><span>{plural(list.length, "Pix", "Pix")}</span><strong>{brl(sumPix(list))}</strong></div>
        <Paged items={list} size={8} label="Páginas dos escolhidos">{(slice) => <ul className={styles.names}>{slice.map((p) => <li key={p.id}><span><strong>{p.nome}</strong>{p.chave}</span><b>{brl(p.total)}</b></li>)}</ul>}</Paged>
        {alerts.length > 0 && (
          <div className={styles.alert}>
            <h3>{alerts.length === 1 ? "Uma chave mudou há pouco" : `${alerts.length} chaves mudaram há pouco`}</h3>
            <p>Fale com a pessoa pelo contato do cadastro antes de pagar na chave nova.</p>
            {alerts.map((p) => <Checkbox key={p.id} checked={checked[p.id] === p.alerta.trocadaEm} onChange={(on) => setChecked({ ...checked, [p.id]: on ? p.alerta.trocadaEm : undefined })}>Conferi a chave de {p.nome}, trocada {ago(p.alerta.trocadaEm)}</Checkbox>)}
          </div>
        )}
        <Problem problem={problem} onRetry={() => confirm(close)} />
        <div className={styles.foot}>
          {missing > 0 && <p id="falta-conferir">{missing === 1 ? "Falta conferir 1 chave." : `Faltam ${missing} chaves para conferir.`}</p>}
          <Button full status={status} disabled={missing > 0} className={missing > 0 ? styles.off : ""} aria-describedby={missing > 0 ? "falta-conferir" : undefined} onClick={() => confirm(close)}>{one ? "Sim, já fiz" : `Sim, já fiz os ${list.length}`}</Button>
          <Button full variant="secondary" onClick={close}>Voltar</Button>
        </div>
      </>
    ))}</Sheet>
  );
}
