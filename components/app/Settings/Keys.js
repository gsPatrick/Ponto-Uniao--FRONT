"use client";
/** Segurança: aparelhos que entram com rosto ou digital. Pede a senha só se o login for antigo. */
import { useCallback, useEffect, useState } from "react";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import { useShell } from "@/components/app/AppShell/AppShell";
import Problem from "@/components/app/Problem/Problem";
import useAction from "@/hooks/useAction";
import { notify } from "@/lib/notify";
import { act } from "@/services/act";
import { addKey, canUse, isHere, isKnown, listKeys, readerName, removeKey } from "@/services/passkeys";
import PasswordSheet from "./Password";
import styles from "./Keys.module.css";

const MOST = 10; // aparelhos por conta
const day = (iso) => new Date(iso).toLocaleDateString("pt-BR", { day: "numeric", month: "long" });

export default function Keys() {
  const { area } = useShell();
  const [items, setItems] = useState(null);
  const [name, setName] = useState(null); // "" quando o aparelho não tem leitor
  const [ask, setAsk] = useState(null); // ação que espera a senha
  const look = useAction();
  const { run, status, problem } = useAction();
  const { run: runLook } = look;
  const load = useCallback(() => runLook(async () => setItems(await listKeys(area))), [area, runLook]);
  useEffect(() => { load(); canUse().then((ok) => setName(ok ? readerName() : "")); }, [load]);

  const turnOn = async (senha) => { await act("addKey", addKey, area, { senha }); notify("Pronto. Na próxima vez, entre sem senha."); await load(); };
  const drop = (key) => async (senha) => { await act("removeKey", removeKey, area, key, senha); notify("Aparelho removido."); await load(); };
  const go = (work) => run(async () => {
    try { await work(); } catch (e) {
      if (e.code === "confirme-senha") return setAsk(() => work);
      if (e.quiet) return notify("Nada mudou."); // a pessoa fechou a janela do aparelho
      if (["repetida", "chave-repetida"].includes(e.code)) { notify("Este aparelho já está ligado."); return load(); }
      throw e;
    }
  });
  const full = items?.length >= MOST;

  if (name === null || (!items && !look.problem)) return null;
  if (!items) return <section className={styles.root} data-item="biometria"><Problem problem={look.problem} onRetry={load} /></section>;
  return (
    <section className={styles.root} data-item="biometria">
      <div className={styles.head}>
        <span className={styles.icon}><Icon name="face" size={30} /></span>
        <p><strong>Entrar com rosto ou digital</strong>{name ? `Use ${name} no lugar da senha. Seu rosto e sua digital não saem do aparelho.` : "Este aparelho não tem leitor de rosto ou digital, ou ele está desligado nos ajustes."}</p>
        {name && !full && !(items.length && isKnown(area)) && <Button status={status} onClick={() => go(turnOn)}>{items.length ? "Ligar neste aparelho" : "Ligar"}</Button>}
      </div>
      {full && !isKnown(area) && <p>Você já tem {MOST} aparelhos. Remova um para ligar este.</p>}
      <Problem problem={problem} onRefresh={load} />
      {items.length > 0 && (
        <ul className={styles.list}>
          {items.map((k) => (
            <li key={k.id}>
              <span><strong>{k.nome}{isHere(area, k) && k.nome !== "Este aparelho" && ", este aparelho"}</strong>Desde {day(k.desde)}{k.usadaEm && `, usado em ${day(k.usadaEm)}`}</span>
              <button type="button" onClick={() => go(drop(k))}>Remover<span className="sr-only">, {k.nome}</span></button>
            </li>
          ))}
        </ul>
      )}
      {ask && <PasswordSheet onSend={ask} onClose={() => setAsk(null)} />}
    </section>
  );
}
