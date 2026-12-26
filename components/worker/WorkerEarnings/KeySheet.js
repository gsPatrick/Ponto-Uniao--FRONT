"use client";
/** Trocar a chave Pix. É o alvo de quem rouba conta: pede a senha e só aceita chave da própria pessoa. */
import { useState } from "react";
import Button from "@/components/atoms/Button/Button";
import Problem from "@/components/app/Problem/Problem";
import Chips from "@/components/molecules/Chips/Chips";
import PasswordField from "@/components/molecules/PasswordField/PasswordField";
import Sheet from "@/components/molecules/Sheet/Sheet";
import TextField from "@/components/molecules/TextField/TextField";
import useAction from "@/hooks/useAction";
import { LIVE } from "@/lib/api";
import { shortDate } from "@/lib/missions";
import { notify } from "@/lib/notify";
import { isCpf, isEmail, isMobile, isRandomKey, maskCpf, maskPhone } from "@/lib/validate";
import { act } from "@/services/act";
import { saveKey } from "@/services/money";
import { mask } from "./parts";
import styles from "./Sheets.module.css";

const TYPES = [["cpf", "CPF"], ["celular", "Celular"], ["email", "E-mail"], ["aleatoria", "Chave aleatória"]];
const FIELD = {
  cpf: { label: "Seu CPF", ok: isCpf, format: maskCpf, maxLength: 14, inputMode: "numeric", hint: "Precisa ser o CPF desta conta.", error: "Digite o CPF completo." },
  celular: { label: "Celular da chave", ok: isMobile, format: maskPhone, maxLength: 15, inputMode: "tel", error: "Digite o DDD e o número." },
  email: { label: "E-mail da chave", ok: isEmail, maxLength: 80, inputMode: "email", autoCapitalize: "none", error: "Falta algo no e-mail. Exemplo: nome@email.com" },
  aleatoria: { label: "Chave aleatória", ok: isRandomKey, maxLength: 80, autoCapitalize: "none", hint: "Copie do aplicativo do seu banco e cole aqui.", error: "A chave tem 32 letras e números, com traços." },
};
/** O que a API recusa e a pessoa resolve no próprio campo. */
const ON_KEY = ["chave-de-outro", "chave-invalida"];

export default function KeySheet({ pix, next, onClose }) {
  const [tipo, setTipo] = useState("email");
  const [chave, setChave] = useState("");
  const [senha, setSenha] = useState("");
  const [tried, setTried] = useState(false);
  const { run, status, problem, clear } = useAction();
  const { ok, format = (v) => v, hint, error, ...field } = FIELD[tipo];
  const badKey = ON_KEY.includes(problem?.code) && problem.text;
  const badPass = problem?.code === "senha-incorreta" && problem.text;
  const right = ok(chave);
  const send = async (close) => {
    setTried(true);
    if (!right || !senha) return;
    if (!(await run(() => act("saveKey", saveKey, { tipo, chave: chave.trim(), senha })))) return;
    notify(pix ? "Chave trocada." : "Chave cadastrada.");
    close();
  };
  return (
    <Sheet title={pix ? "Trocar chave Pix" : "Cadastrar chave Pix"} onClose={onClose}>
      {(close) => (
        <form className={styles.form} noValidate onSubmit={(e) => { e.preventDefault(); send(close); }}>
          {pix && <p className={styles.key}><span>Chave de hoje<strong>{mask(pix)}</strong></span></p>}
          <div className={styles.field}><h3>Qual é a chave nova?</h3><Chips label="Tipo de chave" options={TYPES} value={tipo} onChange={(t) => { setTipo(t); setChave(""); setTried(false); clear(); }} /></div>
          <TextField key={tipo} {...field} autoComplete="off" value={chave} onChange={(e) => { setChave(format(e.target.value)); clear(); }} hint={hint} state={badKey || (tried && !right) ? "error" : right ? "ok" : "idle"} error={badKey || error} />
          <PasswordField label="Sua senha" name="password" autoComplete="current-password" value={senha} onChange={(e) => { setSenha(e.target.value); clear(); }} hint="A mesma que você usa para entrar." state={badPass || (tried && !senha) ? "error" : "idle"} error={badPass || "Digite a sua senha."} />
          <p className={styles.note}>A conta precisa estar no seu nome. A chave nova vale para todo Pix que ainda não foi enviado. O próximo sai em {shortDate(next)}. Avisamos no aplicativo e por e-mail.</p>
          {!badKey && !badPass && <Problem problem={problem} onRetry={() => send(close)} />}
          <Button full type="submit" status={status}>Salvar</Button>
          {!LIVE && <p className={styles.note}>Demonstração: qualquer senha serve.</p>}
        </form>
      )}
    </Sheet>
  );
}
