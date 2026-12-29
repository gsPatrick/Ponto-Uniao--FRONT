"use client";
/** O aplicativo trancado: só abre com o código, ou saindo da conta. Cobre tudo e guarda a tela em que a pessoa estava. */
import { useEffect, useRef, useState } from "react";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import { locked } from "@/components/app/Guide/locked";
import CodeInput from "@/components/molecules/CodeInput/CodeInput";
import { closeSession, route } from "@/lib/apps";
import { SIZE, checkCode, triesLeft } from "@/lib/lock";
import styles from "./Lock.module.css";

const say = (n) => (n === 1 ? "Código errado. Você tem mais 1 tentativa." : `Código errado. Você tem mais ${n} tentativas.`);
export default function Lock({ area, onOpen }) {
  const ref = useRef(null), input = useRef(null);
  const [code, setCode] = useState(""), [error, setError] = useState(""), [busy, setBusy] = useState(false), [left, setLeft] = useState(() => triesLeft(area)), [forgot, setForgot] = useState(false);
  useEffect(() => { const el = ref.current; if (!el.open) el.showModal(); input.current?.focus(); return () => el.close(); }, []);
  const change = async (v) => {
    setCode(v); setError("");
    if (v.length < SIZE) return;
    setBusy(true);
    const ok = await checkCode(area, v).catch(() => false);
    setBusy(false);
    if (ok) return onOpen();
    const n = triesLeft(area);
    setCode(""); setLeft(n); if (n) { setError(say(n)); input.current?.focus(); }
  };
  const out = () => {
    if (!navigator.onLine) return setError("Você está sem internet. Conecte para entrar de novo.");
    closeSession(area); window.location.href = route("/entrar?etapa=entrar");
  };
  const over = !left || forgot;
  return (
    <dialog ref={ref} className={styles.root} aria-labelledby="codigo-t" {...locked}>
      <div className={styles.box}>
        <BrandMark state={busy ? "loading" : "join"} />
        <h2 id="codigo-t">{over ? "Entre com a sua senha" : "Digite o seu código"}</h2>
        <p>{!left ? "Foram muitas tentativas. Entre de novo com a sua senha e crie outro código." : forgot ? "Vamos sair da conta. Entre de novo com a sua senha e crie outro código." : "O código que você criou para abrir o aplicativo."}</p>
        {!over && <CodeInput ref={input} secret length={SIZE} value={code} onChange={change} error={error} busy={busy} />}
        {over && error && <p role="alert" className={styles.bad}>{error}</p>}
        {over ? <Button full onClick={out}>Entrar com a senha</Button> : <Button full variant="quiet" onClick={() => { setError(""); setForgot(true); }}>Esqueci o código</Button>}
        {forgot && left > 0 && <Button full variant="quiet" onClick={() => { setError(""); setForgot(false); }}>Voltar</Button>}
      </div>
    </dialog>
  );
}
