"use client";
/** A entrada do painel. Uma pessoa só usa: não há cadastro aqui. */
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import Problem from "@/components/app/Problem/Problem";
import PasswordField from "@/components/molecules/PasswordField/PasswordField";
import TextField from "@/components/molecules/TextField/TextField";
import useAction from "@/hooks/useAction";
import { isEmail, isPassword } from "@/lib/validate";
import { act } from "@/services/act";
import { enterTeam } from "@/services/equipe/store";
import styles from "./Door.module.css";

export default function Door() {
  const router = useRouter();
  const ended = useSearchParams().get("motivo") === "sessao";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [asked, setAsked] = useState(false);
  const { run, status, problem, clear } = useAction();
  const good = isEmail(email) && isPassword(password);
  const send = async () => {
    setAsked(true);
    if (good && await run(() => act("login", enterTeam, { email, password }))) router.replace("/equipe");
  };
  const mark = status === "loading" ? "loading" : good ? "join" : "empty";
  return (
    <main className={styles.root}>
      <div className={styles.side}><BrandMark key={mark} state={mark} /><p>Painel da equipe</p></div>
      <form method="post" className={styles.form} noValidate onSubmit={(e) => { e.preventDefault(); send(); }}>
        <h1>Entrar</h1>
        <p>{ended ? "Você ficou um tempo sem usar. Entre de novo para continuar." : "Só para quem cuida do Ponto União."}</p>
        <TextField label="E-mail" type="email" autoComplete="username" inputMode="email" value={email} onChange={(e) => { setEmail(e.target.value); clear(); }} state={asked && !isEmail(email) ? "error" : "idle"} error="Digite o seu e-mail, como nome@exemplo.com." />
        <PasswordField label="Senha" autoComplete="current-password" value={password} onChange={(e) => { setPassword(e.target.value); clear(); }} state={asked && !isPassword(password) ? "error" : "idle"} error="A senha tem pelo menos 8 letras ou números." />
        <Problem problem={problem} onRetry={send} onRefresh={clear} />
        <Button full type="submit" status={status}>Entrar</Button>
        <p className={styles.note}>Demonstração: use qualquer e-mail e uma senha de 8 letras. Nada é enviado.</p>
      </form>
    </main>
  );
}
