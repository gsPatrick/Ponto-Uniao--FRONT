"use client";
/** Em Configurações, Segurança: criar, trocar, desligar e quando pedir. Mexer no que existe pede o código atual. */
import { useEffect, useRef, useState } from "react";
import Icon from "@/components/atoms/Icon/Icon";
import Button from "@/components/atoms/Button/Button";
import { useShell } from "@/components/app/AppShell/AppShell";
import CodeInput from "@/components/molecules/CodeInput/CodeInput";
import Sheet from "@/components/molecules/Sheet/Sheet";
import { SIZE, WAITS, askLater, canLock, checkCode, dropCode, hasCode, setWait, triesLeft, waitOf } from "@/lib/lock";
import { notify } from "@/lib/notify";
import items from "@/components/app/Settings/Items.module.css";
import NewCode from "./NewCode";
import styles from "./Lock.module.css";

function Current({ area, text, onOk }) {
  const input = useRef(null), [code, setCode] = useState(""), [error, setError] = useState(triesLeft(area) ? "" : "Muitas tentativas. Feche o aplicativo e entre com a sua senha."), [busy, setBusy] = useState(false);
  useEffect(() => { input.current?.focus(); }, []);
  const change = async (v) => {
    setCode(v); setError("");
    if (v.length < SIZE) return;
    setBusy(true); const ok = await checkCode(area, v).catch(() => false); setBusy(false);
    if (ok) return onOk();
    setCode(""); setError(triesLeft(area) ? "Código errado. Tente de novo." : "Muitas tentativas. Feche o aplicativo e entre com a sua senha.");
  };
  return <div className={styles.new}><h3>{text}</h3><CodeInput ref={input} secret length={SIZE} value={code} onChange={change} error={error} busy={busy} /></div>;
}

export default function LockSetting() {
  const { area } = useShell();
  const [state, setState] = useState(null), [sheet, setSheet] = useState(""), [known, setKnown] = useState(false);
  const load = () => setState({ can: canLock(), on: hasCode(area), wait: waitOf(area) });
  useEffect(load, [area]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!state) return <div className={items.line} aria-busy="true" />;
  const open = (what) => { setKnown(!state.on); setSheet(what); };
  return (
    <div className={styles.setting}>
      <div className={items.line}>
        <span className={items.text}><strong>Código do aplicativo</strong>{state.can ? "4 números para abrir o aplicativo neste aparelho." : "Este navegador não permite criar o código."}</span>
        {state.can && <span className={styles.acts}>
          <button type="button" className={items.act} onClick={() => open("novo")}>{state.on ? "Trocar" : "Criar"}<span className="sr-only"> código do aplicativo</span></button>
          {state.on && <button type="button" className={items.act} onClick={() => open("desligar")}>Desligar<span className="sr-only"> código do aplicativo</span></button>}
        </span>}
      </div>
      {state.on && (
        <label className={items.line}><span className={items.text}><strong>Pedir o código</strong>Ao fechar o aplicativo, ele pede sempre.</span>
          <span className={items.select}>
            <select value={state.wait} onChange={(e) => { if (!setWait(area, e.target.value)) notify("Não deu para salvar. Este aparelho está sem espaço livre."); load(); }}>{WAITS.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select>
            <Icon name="down" size={18} />
          </span>
        </label>
      )}
      {sheet && (
        <Sheet title={sheet === "desligar" ? "Desligar o código" : state.on ? "Trocar o código" : "Criar o código"} onClose={() => { setSheet(""); load(); }}>
          {(close) => (
            <div className={styles.invite}>
              {!known ? <Current area={area} text="Digite o código atual" onOk={() => setKnown(true)} />
                : sheet === "desligar" ? <><p>O aplicativo volta a abrir direto neste aparelho.</p><Button full onClick={() => { dropCode(area); askLater(area); notify("Código desligado."); close(); }}>Desligar</Button></>
                  : <NewCode area={area} onDone={() => { notify("Código salvo."); close(); }} />}
            </div>
          )}
        </Sheet>
      )}
    </div>
  );
}
