"use client";
/** O que foi feito sem internet e não foi aceito depois. Fica à vista até a pessoa dizer que viu. */
import { useState, useSyncExternalStore } from "react";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import Sheet from "@/components/molecules/Sheet/Sheet";
import bar from "@/components/app/Bar/Bar.module.css";
import { actionName, clearRefused, getRefused, noQueue, subscribe } from "@/lib/outbox";
import styles from "./Refused.module.css";

const when = (at) => new Date(at).toLocaleString("pt-BR", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
export const useRefused = () => useSyncExternalStore(subscribe, getRefused, noQueue);

export default function Refused() {
  const items = useRefused();
  const [open, setOpen] = useState(false);
  if (!items.length && !open) return null;
  return (
    <>
      <button type="button" className={`${bar.bar} ${styles.bar}`} onClick={() => setOpen(true)}>
        <BrandMark state="empty" /><span><strong>{items.length === 1 ? "1 ação não foi aceita" : `${items.length} ações não foram aceitas`}</strong>Foram feitas sem internet. Veja o motivo.</span><Icon name="next" />
      </button>
      {open && (
        <Sheet title="Não foi aceito" onClose={() => { setOpen(false); clearRefused(); }}>
          {(close) => (
            <>
              <ul className={styles.list}>{items.map((r) => <li key={r.id}><strong>{actionName(r.name)}</strong><span>{r.why}</span><small>{when(r.at)}</small></li>)}</ul>
              <Button full onClick={close}>Entendi</Button>
            </>
          )}
        </Sheet>
      )}
    </>
  );
}
