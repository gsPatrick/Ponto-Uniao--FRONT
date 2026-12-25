"use client";
/** Folha de filtros. O botão mostra quantas missões sobram antes de aplicar. */
import { useState } from "react";
import Button from "@/components/atoms/Button/Button";
import Switch from "@/components/atoms/Switch/Switch";
import Chips from "@/components/molecules/Chips/Chips";
import Sheet from "@/components/molecules/Sheet/Sheet";
import { HiddenStores } from "@/components/worker/HideStore/HideStore";
import NoPlace from "@/components/worker/NoPlace/NoPlace";
import { NO_FILTERS, WHAT, WHERE } from "@/lib/filters";
import { saveSettings } from "@/services/settings";
import styles from "./WorkerMissions.module.css";

export default function Filters({ settings, count, placed, onClose }) {
  const [draft, setDraft] = useState(() => Object.fromEntries(Object.keys(NO_FILTERS).map((k) => [k, settings[k]])));
  const set = (id, v) => setDraft((d) => ({ ...d, [id]: v }));
  const n = count(draft);
  return (
    <Sheet title="Filtros" onClose={onClose}>
      {(close) => (
        <>
          {!placed && <NoPlace />}
          {[...WHERE, ...WHAT].map((f) => (f.t === "switch"
            ? <Switch key={f.id} checked={draft[f.id]} onChange={(on) => set(f.id, on)} label={<><strong>{f.name}</strong><br />{f.text}</>} />
            : <div key={f.id} className={styles.field}><h3>{f.name}</h3><Chips label={f.name} options={f.options} all={f.all} value={draft[f.id]} onChange={(v) => set(f.id, v)} /></div>))}
          <HiddenStores />
          <div className={styles.apply}>
            <Button full onClick={() => { saveSettings(draft); close(); }}>{n ? `Ver ${n} ${n === 1 ? "missão" : "missões"}` : "Nenhuma missão assim"}</Button>
            <button type="button" className={styles.link} onClick={() => setDraft(NO_FILTERS)}>Limpar filtros</button>
          </div>
        </>
      )}
    </Sheet>
  );
}
