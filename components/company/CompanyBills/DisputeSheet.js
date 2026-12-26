"use client";
/** A empresa aponta qual cobrança está errada e por quê. */
import { useState } from "react";
import Button from "@/components/atoms/Button/Button";
import Select from "@/components/atoms/Select/Select";
import Problem from "@/components/app/Problem/Problem";
import Chips from "@/components/molecules/Chips/Chips";
import Paged from "@/components/molecules/Paged/Paged";
import Sheet from "@/components/molecules/Sheet/Sheet";
import look from "@/components/worker/WorkerEarnings/Sheets.module.css";
import useAction from "@/hooks/useAction";
import useSettings from "@/hooks/useSettings";
import { LIVE } from "@/lib/api";
import { unitName } from "@/lib/bills";
import { dayShort, role } from "@/lib/missions";
import { notify } from "@/lib/notify";
import { brl } from "@/lib/themes";
import { act } from "@/services/act";
import { contest } from "@/services/billing";
import { useConfig } from "@/services/config";
import styles from "./CompanyBills.module.css";

const PAGE = 5;

export default function DisputeSheet({ bills, bill, units, onClose }) {
  const [{ contestadas }] = useSettings();
  const { motivos, limites } = useConfig();
  const { run, status, problem } = useAction();
  const [from, setFrom] = useState(bill.id);
  const [pick, setPick] = useState(null);
  const [reason, setReason] = useState(null);
  const [text, setText] = useState("");
  const [tried, setTried] = useState(false);
  const items = bills.find((b) => b.id === from).items.filter((i) => i.people > 0 && !contestadas.some((c) => c.item.id === i.id));
  const ready = pick && reason;
  return (
    <Sheet title="Contestar cobrança" onClose={onClose}>{(close) => (
      <>
        {bills.length > 1 && <div className={styles.from}><Select label="Fatura" options={bills.map((b) => [b.id, b.unidade ? `${b.name}, ${unitName(units)(b.unidade)}` : b.name])} value={from} onChange={(id) => { setFrom(id); setPick(null); }} /></div>}
        <fieldset className={look.choose}>
          <legend>Qual missão?</legend>
          {items.length ? <Paged items={items} size={PAGE} label="Páginas das missões" reset={from}>{(slice) => <div className={styles.picks}>{slice.map((i) => (
            <label key={i.id}><input type="radio" name="missao" className="sr-only" checked={pick === i.id} onChange={() => setPick(i.id)} />
              <span className={look.line}><span><strong>{role(i.role).name}</strong><br />{dayShort(i.date)}, {unitName(units)(i.unit)}</span><b>{brl(i.pay)}</b></span></label>
          ))}</div>}</Paged> : <p>Todas as missões desta fatura já foram contestadas.</p>}
        </fieldset>
        <div className={look.field}><h3>O que está errado?</h3><Chips label="Motivo" options={motivos.fatura} value={reason} onChange={setReason} /></div>
        <label className={look.field}><strong>Conte mais, se quiser</strong><textarea rows={4} maxLength={limites.contestacaoDaFatura} value={text} onChange={(e) => setText(e.target.value)} /></label>
        <div className={look.foot}>
          {tried && !ready && <p role="alert" className={styles.miss}>{!pick ? "Escolha a missão." : "Escolha o motivo."}</p>}
          <Problem problem={problem} onRefresh={close} />
          <Button full status={status} onClick={async () => {
            if (!ready) return setTried(true);
            if (!(await run(() => act("contest", contest, { bill: from, item: items.find((i) => i.id === pick), motivo: reason, texto: text.trim() })))) return;
            notify("Contestação registrada.");
            close();
          }}>Enviar</Button>
          {!LIVE && <p className={look.note}>Demonstração: fica só neste aparelho e ninguém recebe ainda.</p>}
        </div>
      </>
    )}</Sheet>
  );
}
