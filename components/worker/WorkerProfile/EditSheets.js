"use client";
/** Folhas de Seus dados. Contato pede senha e código; endereço, o CEP; o resto salva direto. */
import { useEffect, useRef, useState } from "react";
import Button from "@/components/atoms/Button/Button";
import Problem from "@/components/app/Problem/Problem";
import CodeInput from "@/components/molecules/CodeInput/CodeInput";
import PasswordField from "@/components/molecules/PasswordField/PasswordField";
import Sheet from "@/components/molecules/Sheet/Sheet";
import TextField from "@/components/molecules/TextField/TextField";
import useAction from "@/hooks/useAction";
import useCheck from "@/hooks/useCheck";
import { notify } from "@/lib/notify";
import { isCep, maskCep, maskPhone } from "@/lib/validate";
import { act } from "@/services/act";
import { findCep } from "@/services/onboarding";
import { confirmContact, saveProfile, sendContactCode } from "@/services/profile";
import styles from "./Sheets.module.css";

const LINE = 120; // o mesmo limite da API
const SHORT = "Escreva pelo menos 2 letras.";
const CODE = 6;

/** Apelido e contato de emergência. Vazio apaga o que estava. */
function Plain({ item, value: old, onClose }) {
  const [value, setValue] = useState(old || "");
  const [tried, setTried] = useState(false);
  const { run, status, problem } = useAction();
  const text = value.trim();
  const phone = item.input === "tel";
  const ok = !text || (item.check ? item.check(text) : text.length >= 2);
  const send = async (close) => {
    setTried(true);
    if (!ok) return;
    if (text === (old || "")) return close();
    if (!(await run(() => act("saveProfile", saveProfile, { [item.id]: text })))) return;
    notify("Salvo.");
    close();
  };
  return (
    <Sheet title={item.name} onClose={onClose}>
      {(close) => (
        <form className={styles.form} noValidate onSubmit={(e) => { e.preventDefault(); send(close); }}>
          <TextField label={item.name} hint={item.text} value={value} maxLength={phone ? 15 : item.max || LINE} inputMode={phone ? "tel" : undefined} onChange={(e) => setValue(phone ? maskPhone(e.target.value) : e.target.value)} state={tried && !ok ? "error" : "idle"} error={item.error || SHORT} />
          <Problem problem={problem} onRetry={() => send(close)} />
          <Button full type="submit" status={status}>Salvar</Button>
        </form>
      )}
    </Sheet>
  );
}

/** Sem o CEP, a distância das missões some: endereço novo sempre leva o CEP dele. */
function Address({ settings, onClose }) {
  const [cep, setCep] = useState(settings.cep);
  const [value, setValue] = useState(settings.endereco);
  const [tried, setTried] = useState(false);
  const { run, status, problem } = useAction();
  const look = useCheck(cep, isCep(cep) && cep !== settings.cep, findCep);
  const filled = useRef("");
  useEffect(() => {
    if (!look.data) return;
    const { rua, bairro, cidade, uf } = look.data;
    const next = [rua, bairro, cidade, uf].filter(Boolean).join(", ");
    // Só troca o endereço antigo ou o que veio da busca; nunca o que a pessoa acabou de escrever.
    setValue((now) => ([settings.endereco, filled.current, ""].includes(now) ? next : now));
    filled.current = next;
  }, [look.data, settings.endereco]);
  const text = value.trim();
  const okCep = isCep(cep) && !["busy", "error"].includes(look.status);
  const okText = text.length >= 2 && text !== filled.current;
  const same = cep === settings.cep && text === settings.endereco;
  const send = async (close) => {
    setTried(true);
    if (!okCep || !okText) return;
    if (same) return close();
    if (!(await run(() => act("saveProfile", saveProfile, { cep, endereco: text })))) return;
    notify("Endereço salvo.");
    close();
  };
  return (
    <Sheet title="Endereço" onClose={onClose}>
      {(close) => (
        <form className={styles.form} noValidate onSubmit={(e) => { e.preventDefault(); send(close); }}>
          <TextField label="CEP" value={cep} maxLength={9} inputMode="numeric" autoComplete="postal-code" placeholder="00000-000" onChange={(e) => setCep(maskCep(e.target.value))}
            hint={look.status === "busy" ? "Buscando endereço..." : look.status === "ok" && !look.data ? "A busca está fora do ar. Escreva o endereço abaixo." : "É ele que diz a distância até as missões."}
            state={look.status === "error" ? "error" : look.status === "busy" ? "busy" : tried && !okCep ? "error" : isCep(cep) ? "ok" : "idle"} error={look.error || "O CEP tem 8 números."} />
          <TextField label="Endereço completo" value={value} maxLength={LINE} autoComplete="street-address" onChange={(e) => setValue(e.target.value)} hint="Confira e inclua o número." state={tried && !okText ? "error" : "idle"} error={text ? "Falta o número da casa ou do prédio." : "Escreva a rua, o número e o bairro."} />
          <p className={styles.note}>As lojas não veem o seu endereço.</p>
          <Problem problem={problem} onRetry={() => send(close)} />
          <Button full type="submit" status={status}>Salvar</Button>
        </form>
      )}
    </Sheet>
  );
}

const CONTACT = {
  telefone: { type: "tel", label: "Celular novo", complete: "tel", max: 15, ask: "Digite o DDD e o número." },
  email: { type: "email", label: "E-mail novo", complete: "email", max: 80, ask: "Falta algo no e-mail. Exemplo: nome@email.com" },
};
const ON_FIELD = ["email-ocupado", "mesmo-contato"];
/** E-mail e celular: a senha prova quem é, e o código prova que a mensagem chega. */
function Contact({ item, settings, onClose }) {
  const kind = CONTACT[item.id];
  const mail = item.id === "email";
  const [value, setValue] = useState("");
  const [senha, setSenha] = useState("");
  const [tried, setTried] = useState(false);
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState("");
  const ask = useAction();
  const check = useAction();
  const text = value.trim();
  const ok = item.check(text);
  const to = mail ? text : settings.email;
  const badField = ON_FIELD.includes(ask.problem?.code) && ask.problem.text;
  const badPass = ask.problem?.code === "senha-incorreta" && ask.problem.text;
  const badCode = check.problem?.code === "codigo-incorreto" && check.problem.text;
  const send = async () => {
    setTried(true);
    if (!ok || !senha) return;
    if (await ask.run(() => act("sendContactCode", sendContactCode, item.id, text, senha))) { check.clear(); setCode(""); setSent(true); }
  };
  const confirm = async (close) => {
    if (code.length < CODE) return notify(`O código tem ${CODE} números.`);
    if (!(await check.run(() => act("confirmContact", confirmContact, item.id, text, code)))) return;
    notify(mail ? "E-mail trocado." : "Celular trocado.");
    close();
  };
  return (
    <Sheet title={`${settings[item.id] ? "Trocar" : "Adicionar"} ${mail ? "e-mail" : "celular"}`} onClose={onClose}>
      {(close) => (sent ? (
        <form className={styles.form} noValidate onSubmit={(e) => { e.preventDefault(); confirm(close); }}>
          <p className={styles.wrap}>Enviamos um código para <strong>{to}</strong>. {mail ? "O e-mail só muda depois dele." : "Ele vai para o seu e-mail, e o celular só muda depois dele."}</p>
          <CodeInput value={code} onChange={(v) => { setCode(v); check.clear(); }} error={badCode || ""} busy={check.status === "loading"} />
          {!badCode && <Problem problem={check.problem?.next === "atualizar" ? { ...check.problem, next: null } : check.problem} onRetry={() => confirm(close)} />}
          <Problem problem={ask.problem} onRetry={send} />
          <Button full type="submit" status={check.status}>Confirmar</Button>
          <Button full variant="quiet" status={ask.status} onClick={async () => { if (await ask.run(() => act("sendContactCode", sendContactCode, item.id, text, senha))) { check.clear(); setCode(""); notify("Código enviado de novo."); } }}>Enviar outro código</Button>
          <Button full variant="quiet" onClick={() => { ask.clear(); setSent(false); }}>{mail ? "Corrigir o e-mail" : "Corrigir o celular"}</Button>
          <p className={styles.note}>Demonstração: use 123456.</p>
        </form>
      ) : (
        <form className={styles.form} noValidate onSubmit={(e) => { e.preventDefault(); send(); }}>
          {settings[item.id] && <p className={styles.wrap}>Hoje é <strong>{settings[item.id]}</strong>.</p>}
          <TextField label={kind.label} type={kind.type} inputMode={kind.type} autoComplete={kind.complete} autoCapitalize="none" maxLength={kind.max} value={value} onChange={(e) => { setValue(mail ? e.target.value : maskPhone(e.target.value)); ask.clear(); }}
            state={badField || (tried && !ok) ? "error" : ok ? "ok" : "idle"} error={badField || kind.ask} />
          <PasswordField label="Sua senha" name="password" autoComplete="current-password" value={senha} onChange={(e) => { setSenha(e.target.value); ask.clear(); }} hint="A mesma que você usa para entrar." state={badPass || (tried && !senha) ? "error" : "idle"} error={badPass || "Digite a sua senha."} />
          {!badField && !badPass && <Problem problem={ask.problem} onRetry={send} />}
          <Button full type="submit" status={ask.status}>Continuar</Button>
          <p className={styles.note}>Demonstração: qualquer senha serve.</p>
        </form>
      ))}
    </Sheet>
  );
}

/** A folha certa para cada dado. */
export default function DataSheet({ item, settings, onClose }) {
  if (item.id === "endereco") return <Address settings={settings} onClose={onClose} />;
  if (CONTACT[item.id]) return <Contact item={item} settings={settings} onClose={onClose} />;
  return <Plain item={item} value={settings[item.id]} onClose={onClose} />;
}
