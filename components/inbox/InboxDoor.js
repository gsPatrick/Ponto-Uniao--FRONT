"use client";
import { useState } from "react";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import PasswordField from "@/components/molecules/PasswordField/PasswordField";
import TextField from "@/components/molecules/TextField/TextField";
import { EMAIL_MAX, isEmail, PASSWORD_MAX } from "@/lib/validate";
import { act } from "@/services/act";
import { openInbox } from "@/services/inbox";
import styles from "./Inbox.module.css";

/** Entra com o e-mail e a senha da conta. O ponto encosta no U conforme os campos ficam prontos. */
export default function InboxDoor({ onOpen }) {
  const [email, setEmail] = useState(""), [password, setPassword] = useState("");
  const [tried, setTried] = useState(false), [status, setStatus] = useState("idle"), [error, setError] = useState("");
  const good = isEmail(email), ready = good && password.length > 0;
  const submit = async (e) => {
    e.preventDefault(); setTried(true); setError("");
    if (!ready || status !== "idle") return;
    setStatus("loading");
    try { onOpen(await act("openInbox", openInbox, { email: email.trim(), password })); } catch (x) { setError(x.message); setStatus("idle"); }
  };
  return (
    <div className={styles.door}>
      <div className={styles.side} aria-hidden="true"><BrandMark state={ready ? "join" : "rest"} /><p>Seus códigos e avisos, em um lugar só.</p></div>
      <form className={styles.form} onSubmit={submit} noValidate>
        <h1>Caixa de entrada</h1>
        <p>Use o mesmo e-mail e a mesma senha da sua conta.</p>
        <TextField label="E-mail" type="email" name="email" autoComplete="username" inputMode="email" maxLength={EMAIL_MAX} value={email} onChange={(e) => setEmail(e.target.value)} state={tried && !good ? "error" : good ? "ok" : "idle"} error="Falta algo no e-mail. Exemplo: nome@email.com" />
        <PasswordField label="Senha" name="password" autoComplete="current-password" maxLength={PASSWORD_MAX} value={password} onChange={(e) => setPassword(e.target.value)} state={tried && !password ? "error" : "idle"} error="Digite a sua senha." />
        {error && <p className={styles.fail} role="alert">{error}</p>}
        <Button full type="submit" status={status}>Abrir a caixa</Button>
      </form>
    </div>
  );
}
