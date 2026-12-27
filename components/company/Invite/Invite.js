"use client";
/**
 * Invite: a pessoa convidada cria o acesso dela, no visual das telas de entrar.
 *
 * aberto     mostra a empresa e o papel; pede nome e senha
 * usado      o convite já foi aceito
 * vencido    passou do prazo sem ninguém aceitar
 * temConta   o e-mail do convite já abre outra empresa
 * cancelado  o código existiu, mas saiu da lista de gestores
 * invalido   endereço sem código, ou com um código que nunca existe
 *
 * A senha só vive neste formulário: não é salva nem enviada. O endereço leva
 * apenas o código do convite.
 */
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import Lost from "@/components/app/Lost/Lost";
import Problem from "@/components/app/Problem/Problem";
import Avatar from "@/components/atoms/Avatar/Avatar";
import Button from "@/components/atoms/Button/Button";
import PasswordField from "@/components/molecules/PasswordField/PasswordField";
import TextField from "@/components/molecules/TextField/TextField";
import AuthPanel from "@/components/organisms/AuthPanel/AuthPanel";
import form from "@/components/organisms/AuthForms/AuthForms.module.css";
import gate from "@/components/templates/AuthGate/AuthGate.module.css";
import useAction from "@/hooks/useAction";
import useSettings from "@/hooks/useSettings";
import useTheme from "@/hooks/useTheme";
import useTrouble from "@/hooks/useTrouble";
import { LIVE } from "@/lib/api";
import { openSession, route } from "@/lib/apps";
import { ACCESS } from "@/lib/company";
import { LEGAL_VERSION } from "@/lib/legal/meta";
import { isFullName, isPassword, PASSWORD_MAX } from "@/lib/validate";
import { act } from "@/services/act";
import { acceptInvite, busyDevice, inviteState } from "@/services/invite";
import { startRules, useRules } from "@/services/rules";
import { companyStore } from "@/services/settings";
import { setTrouble } from "@/services/trouble";
import styles from "./Invite.module.css";

const CELEBRATE = 620;
const ENTER = 360;
const NAME_MAX = 50;
const PASSWORD_HINT = "Use pelo menos 8 caracteres.";

const never = () => () => {};
/** Os dados estão no aparelho: no servidor ainda não dá para saber se o convite vale. */
const useHere = () => useSyncExternalStore(never, () => true, () => false);
const hideMail = (v) => v.replace(/^(.{1,2})[^@]*(@.*)$/, "$1•••$2");

/** Convites que não abrem mais: o que houve e o próximo passo. */
const CLOSED = {
  usado: { view: "entrar", title: "Este convite já foi usado", text: "Se foi você, entre com o e-mail que recebeu o convite.", act: ["Entrar", "/entrar?etapa=entrar"] },
  vencido: { view: "esqueci", title: "Este convite venceu", text: "Peça outro a quem convidou você. O novo chega no mesmo e-mail.", act: ["Ir para o site", "/"] },
  temConta: { view: "entrar", title: "Este e-mail já abre outra empresa", text: "Cada e-mail entra em uma empresa só. Peça o convite em outro e-mail a quem convidou você.", act: ["Entrar", "/entrar?etapa=entrar"] },
  cancelado: { view: "esqueci", title: "Este convite não vale mais", text: "A empresa cancelou o convite. Se foi engano, peça outro a quem convidou você.", act: ["Ir para o site", "/"] },
  invalido: { view: "esqueci", title: "Não achamos este convite", text: "O endereço pode estar incompleto. Abra de novo pela mensagem que você recebeu ou peça outro.", act: ["Ir para o site", "/"] },
};

function Head({ title, children }) {
  const ref = useRef(null);
  useEffect(() => { ref.current?.focus({ preventScroll: true }); }, []);
  return <div className={form.head}><h1 ref={ref} tabIndex={-1} className={form.title}>{title}</h1>{children && <p className={form.text}>{children}</p>}</div>;
}

function Accept({ guest, settings, onProgress, onFail, onStart, onAccept }) {
  const [name, setName] = useState(guest.nome);
  const [password, setPassword] = useState("");
  const [tried, setTried] = useState(false);
  const { run, status, problem } = useAction();
  const [done, setDone] = useState(false);
  const [busy] = useState(busyDevice);
  const [okName, okPassword] = [isFullName(name), isPassword(password)];
  useEffect(() => { onProgress((okName + okPassword) / 2); }, [okName, okPassword, onProgress]);
  const place = settings.unidades.find((u) => u.id === guest.unidade)?.nome;
  const mark = (ok) => (ok ? "ok" : tried ? "error" : "idle");
  const submit = async (e) => {
    e.preventDefault();
    if (done) return;
    setTried(true);
    if (!okName || !okPassword) return onFail();
    // Só comemora depois da resposta; se falhar, o que foi escrito fica.
    onStart();
    if (!(await run(() => act("acceptInvite", acceptInvite, { id: guest.id, name: name.trim(), password, acceptedVersion: LEGAL_VERSION })))) return onFail();
    setDone(true);
    onAccept(name.trim());
  };
  return (
    <form className={form.form} onSubmit={submit} noValidate>
      <Head title="Você recebeu um convite" />
      <div className={styles.company}>
        <Avatar name={settings.nome} src={settings.foto} />
        <p><strong>{settings.nome}</strong>{ACCESS[guest.papel][0]}, {place || "todas as unidades"}<span>{ACCESS[guest.papel][1]}</span></p>
      </div>
      <TextField tight label="Seu nome" name="name" autoComplete="name" maxLength={NAME_MAX} value={name} onChange={(e) => setName(e.target.value)} state={mark(okName)} error="Escreva nome e sobrenome." />
      <PasswordField meter label="Crie uma senha" name="new-password" autoComplete="new-password" maxLength={PASSWORD_MAX} value={password} onChange={(e) => setPassword(e.target.value)} state={mark(okPassword)} hint={PASSWORD_HINT} error={PASSWORD_HINT} />
      <Problem problem={problem && { ...problem, next: problem.next === "entrar" ? null : problem.next }} onRetry={() => submit({ preventDefault() {} })} />
      {busy && !done && <p className={styles.other}>Há uma conta de empresa aberta neste aparelho. Ao aceitar, ele passa para a sua.</p>}
      <div className={form.actions}>
        <Button full type="submit" status={done ? "done" : status} doneLabel="Tudo certo">Aceitar e entrar</Button>
        <p className={form.legal}>{guest.email && `Você entra com o e-mail ${hideMail(guest.email)}. `}Ao aceitar, concorda com os <a className={form.doc} href="/termos" target="_blank" rel="noopener">Termos de uso<span className="sr-only"> (abre em outra aba)</span></a> e a <a className={form.doc} href="/privacidade" target="_blank" rel="noopener">Política de privacidade<span className="sr-only"> (abre em outra aba)</span></a>.</p>
      </div>
      {!LIVE && <p className={form.demo}>Demonstração: a senha não é guardada, e o convite só vale neste navegador.</p>}
    </form>
  );
}

const Closed = ({ kind }) => (
  <div className={form.form}>
    <Head title={CLOSED[kind].title}>{CLOSED[kind].text}</Head>
    <div className={form.choices}><Button full as={Link} href={route(CLOSED[kind].act[1])}>{CLOSED[kind].act[0]}</Button></div>
  </div>
);

export default function Invite({ id }) {
  const here = useHere();
  useRules();
  useEffect(startRules, []);
  const [theme, setTheme] = useTheme();
  const [settings] = useSettings(companyStore);
  const [progress, setProgress] = useState(0);
  const [failed, setFailed] = useState(0);
  const [lean, setLean] = useState(false);
  const [joined, setJoined] = useState(false);
  const [going, setGoing] = useState(false); // aceitando: o convite já conta como usado antes da comemoração
  const [done, setDone] = useState("");
  const [out, setOut] = useState(false);
  const trouble = useTrouble();
  const timer = useRef();
  useEffect(() => () => clearTimeout(timer.current), []);
  if (!here) return <main className={gate.gate} />;
  if (trouble === "carregar") return <Lost title="O convite não abriu." text="Pode ser a conexão ou algo do nosso lado. Ele continua valendo."><Button onClick={() => setTrouble("")}>Tentar de novo</Button></Lost>;

  const guest = settings.gestores.find((g) => g.id === id);
  // Depois de aceitar, o convite vira "usado"; quem aceitou continua na comemoração.
  const kind = joined || going ? "aberto" : inviteState(id, guest);
  const view = done ? "sucesso" : CLOSED[kind]?.view || "cadastro";

  const accept = (name) => {
    setJoined(true);
    timer.current = setTimeout(() => setDone(`${name.split(/\s+/)[0]}, você entrou em ${settings.nome} como ${ACCESS[guest.papel][0]}.`), CELEBRATE);
  };
  /** A cor cobre a tela e, na área, se recolhe na logo. */
  const enter = () => {
    openSession("empresa");
    const still = document.documentElement.dataset.movimento === "menos" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!still) { setOut(true); try { sessionStorage.setItem("painel", "1"); } catch {} }
    timer.current = setTimeout(() => { window.location.href = "/empresa"; }, still ? 0 : ENTER);
  };

  return (
    <main className={`${gate.gate} ${gate[view]} ${out ? gate.saindo : ""}`}>
      <AuthPanel view={view} progress={progress} joined={joined} failed={failed} lean={lean} out={out} theme={theme} onTheme={setTheme} message={done} area="empresa" onEnter={enter} />
      <section className={gate.side} onFocus={(e) => setLean(e.target.matches("input"))} onBlur={() => setLean(false)}>
        <div className={`${gate.inner} ${done ? gate.leaving : ""}`} inert={done ? "" : undefined}>
          {kind === "aberto" && guest ? <Accept guest={guest} settings={settings} onProgress={setProgress} onStart={() => setGoing(true)} onFail={() => { setGoing(false); setFailed((n) => n + 1); }} onAccept={accept} /> : <Closed key={kind} kind={kind} />}
        </div>
      </section>
    </main>
  );
}
