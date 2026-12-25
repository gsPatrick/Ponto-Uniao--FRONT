"use client";
/** Confirme que é você: a senha antes de mexer no que um ladrão de conta mexeria. A folha só fecha quando dá certo. */
import { useState } from "react";
import Button from "@/components/atoms/Button/Button";
import Problem from "@/components/app/Problem/Problem";
import PasswordField from "@/components/molecules/PasswordField/PasswordField";
import Sheet from "@/components/molecules/Sheet/Sheet";
import useAction from "@/hooks/useAction";
import styles from "./Sheets.module.css";

const EMPTY = "Digite a sua senha.";
/** Senha com o erro no próprio campo. error: "" ou a mensagem. */
export const Secret = ({ value, error, onChange, ...rest }) => (
  <PasswordField label="Sua senha" name="password" autoComplete="current-password" value={value} state={error ? "error" : "idle"} error={error} onChange={(e) => onChange(e.target.value)} {...rest} />
);
export const isWrong = (problem) => problem?.code === "senha-incorreta";

/** onSend(senha) lança o erro da API ou termina. */
export default function PasswordSheet({ title = "Confirme que é você", text, send = "Continuar", onSend, onClose }) {
  const { run, status, problem, clear } = useAction();
  const [senha, setSenha] = useState("");
  const [empty, setEmpty] = useState(false);
  const wrong = isWrong(problem);
  const go = async (close) => {
    if (!senha) return setEmpty(true);
    if (await run(() => onSend(senha))) close();
  };
  return (
    <Sheet title={title} onClose={onClose}>
      {(close) => (
        <form className={styles.form} noValidate onSubmit={(e) => { e.preventDefault(); go(close); }}>
          {text && <p>{text}</p>}
          <Secret value={senha} autoFocus error={empty ? EMPTY : wrong ? problem.text : ""} onChange={(v) => { setSenha(v); setEmpty(false); clear(); }} />
          {!wrong && <Problem problem={problem} onRetry={() => go(close)} />}
          <Button full type="submit" status={status}>{send}</Button>
        </form>
      )}
    </Sheet>
  );
}
