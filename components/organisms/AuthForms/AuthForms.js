"use client";
/** A porta de entrada e os cinco formulários de acesso. Cada um avisa o painel do seu progresso. */
import { useEffect, useRef, useState } from "react";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import Checkbox from "@/components/atoms/Checkbox/Checkbox";
import Icon from "@/components/atoms/Icon/Icon";
import CodeInput from "@/components/molecules/CodeInput/CodeInput";
import PasswordField from "@/components/molecules/PasswordField/PasswordField";
import Segmented from "@/components/molecules/Segmented/Segmented";
import TextField from "@/components/molecules/TextField/TextField";
import { act } from "@/services/act";
import { checkCnpj, checkCpf, CNPJ_TAKEN, CPF_TAKEN, DEMO, DEMO_CODE, DEMO_CPF, DEMO_MAIL, DEMO_OFF, DEMO_OLD, DEMO_TAKEN, DEMO_TAKEN_CNPJ, login, register, resetPassword, sendCode, verifyCode, keepKind, lastKind } from "@/services/auth";
import useCheck from "@/hooks/useCheck";
import { backArea } from "@/lib/back";
import { contactsOf } from "@/lib/contact";
import { useConfig } from "@/services/config";
import { LEGAL_VERSION } from "@/lib/legal/meta";
import { EMAIL_MAX, hideCpf, PASSWORD_MAX, isCnpj, isCpf, isEmail, isFullName, isName, isPassword, maskCnpj, maskCpf, isCep, maskCep } from "@/lib/validate";
import { inboxOn } from "@/services/inbox";
import { canAutofill, enterWithKey, isKnown } from "@/services/passkeys";
import { companyDraft, workerDraft } from "@/services/onboarding";
import styles from "./AuthForms.module.css";

const EMAIL_ERROR = "Falta algo no e-mail. Exemplo: nome@email.com";
const PASSWORD_ERROR = "Use pelo menos 8 caracteres.";
/** Onde continuar quando a resposta não diz a área: a da tela em que a pessoa estava, ou a última usada. */
const homeKind = () => { const area = backArea(); return area && area !== "admin" ? area : lastKind(); }; // a área do admin só abre para quem o acesso disser
const TAKEN = ["cpf-ocupado", "cnpj-ocupado", "email-ocupado"];
/** Recusas da chave de acesso que a pessoa precisa ler. As outras são só a sugestão do teclado que não abriu. */
const KEY_REFUSED = ["chave-removida", "chave-recusada", "conta-suspensa", "sem-empresa", "outra-area"];
const GATE = [{ id: "entrar", name: "Entrar" }, { id: "cadastro", name: "Criar conta" }];
/** Situação da consulta → estado do campo. */
const STATE = { idle: "busy", busy: "busy", ok: "ok", error: "error" };
const AREAS = { autonomo: "Quero trabalhar", empresa: "Minha empresa" };
const KINDS = [{ id: "autonomo", name: "Quero trabalhar" }, { id: "empresa", name: "Sou empresa" }];

/** Cadastros que podem ter ficado pela metade, e onde cada um continua. */
const DRAFTS = [[workerDraft, "cadastro"], [companyDraft, "cadastro/empresa"]];
const NAME_MAX = 40; // o mesmo limite da Conta da empresa
const CPF_SIZE = 14;
const CNPJ_SIZE = 18;

/** Estado de um campo: erro só aparece depois de sair dele, tentar enviar ou completar o tamanho (size). */
function useField(rule, initial = "", { format = (v) => v, size = Infinity } = {}) {
  const [value, setValue] = useState(initial);
  const [touched, setTouched] = useState(false);
  const valid = rule(value);
  return {
    value, valid, set: setValue, touch: () => setTouched(true),
    props: {
      value,
      state: valid ? "ok" : touched || value.length >= size ? "error" : "idle",
      onChange: (e) => { setValue(format(e.target.value)); setTouched(false); },
      onBlur: () => value && setTouched(true),
    },
  };
}

/** Tempo para o sucesso ser visto antes de mudar de etapa. */
const HOLD = 560;
const later = (fn) => () => setTimeout(fn, HOLD);

/** Envio com espera, falha e bloqueio de clique duplo. */
function useSubmit(name, action, onDone, onFail) {
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState(null);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const run = async (data) => {
    if (status !== "idle") return;
    setError(null);
    setStatus("loading");
    try {
      const result = await act(name, action, data);
      if (!alive.current) return;
      setStatus("done");
      onDone(data, result || {});
    } catch (e) {
      if (!alive.current) return;
      setStatus("idle");
      setError(e);
      onFail?.();
    }
  };
  return { status, error, run, clear: () => setError(null), again: () => setStatus("idle") };
}

/** Abre em outra aba para a pessoa não perder o que já preencheu. */
const Doc = ({ href, children }) => (
  <a className={styles.doc} href={href} target="_blank" rel="noopener">{children}<span className="sr-only"> (abre em outra aba)</span></a>
);

const useProgress = (value, report) => useEffect(() => { report(value); }, [value, report]);

function Head({ title, text, onBack }) {
  const ref = useRef(null);
  useEffect(() => { ref.current?.focus({ preventScroll: true }); }, []);
  return (
    <div className={styles.head}>
      {onBack && <button type="button" className={styles.back} onClick={onBack}><Icon name="back" />Voltar</button>}
      <h1 ref={ref} tabIndex={-1} className={styles.title}>{title}</h1>
      {text && <p className={styles.text}>{text}</p>}
    </div>
  );
}

/** "40 s" ou "3 min". */
const span = (s) => (s < 100 ? `${s} s` : `${Math.ceil(s / 60)} min`);
/** Segundos que faltam para poder repetir. */
function useWait(ms) {
  const [left, setLeft] = useState(0);
  useEffect(() => {
    if (!ms) return setLeft(0);
    const end = Date.now() + ms;
    const tick = () => setLeft(Math.max(0, Math.ceil((end - Date.now()) / 1000)));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [ms]);
  return left;
}
const HELP = { whats: () => "Falar pelo WhatsApp", telefone: (c) => `Ligar para ${c.text}`, email: (c) => `Escrever para ${c.text}` };
/** O que houve, em quanto tempo dá para repetir e a saída. quiet: o texto já está no campo. */
function Fail({ error, quiet, go, email }) {
  const left = useWait(error?.wait);
  const { contatos } = useConfig();
  if (!error) return null;
  // Quem não consegue entrar não chega ao suporte do aplicativo. Sem contato nenhum, fica só a mensagem.
  const contacts = error.code === "conta-suspensa" ? contactsOf(contatos).filter((c) => HELP[c.id]) : [];
  return (
    <>
      {!quiet && <p className={styles.fail} role="alert">{error.message || "Não deu certo. Tente de novo."}</p>}
      {left > 0 && <p className={styles.wait}>Tente de novo em {span(left)}.</p>}
      {contacts.length > 0 && <p className={styles.help}>{contacts.map((c) => <a key={c.id} href={c.href} {...(c.out && { target: "_blank", rel: "noopener" })}>{HELP[c.id](c)}{c.out && <span className="sr-only"> (abre em outra aba)</span>}</a>)}</p>}
      {error.code === "permissao-venceu" && <button type="button" className={styles.link} onClick={() => go("esqueci", email)}>Pedir outro código</button>}
      {error.campo === "aceite" && <button type="button" className={styles.link} onClick={() => window.location.reload()}>Abrir a versão nova</button>}
    </>
  );
}
function Taken({ children, go, email }) {
  return (
    <p className={styles.taken}>
      <span>{children}</span>
      <button type="button" className={styles.link} onClick={() => go("entrar", email)}>Entrar</button>
      <button type="button" className={styles.link} onClick={() => go("esqueci", email)}>Recuperar senha</button>
    </p>
  );
}

/** Quem entrou, com senha, código ou rosto, vai para a área; ou para o cadastro que ficou pela metade. */
function welcome(me, finish) {
  const company = me.tipo === "empresa";
  if (me.tipo && me.tipo !== "admin") keepKind(me.tipo);
  if (me.destino === "cadastro") return finish("Falta terminar seu cadastro.", company ? "cadastro/empresa" : "cadastro");
  finish(me.email ? `Você entrou como ${me.email}.` : "Você entrou.", me.tipo || homeKind());
}

/** A porta: duas escolhas. Apontar para um botão já chama o ponto. */
export function StartForm({ app, go, leave, onProgress }) {
  const call = { onPointerEnter: () => onProgress(1), onPointerLeave: () => onProgress(0), onFocus: () => onProgress(1), onBlur: () => onProgress(0) };
  return (
    <div className={styles.form}>
      {leave && <a className={styles.site} href="/" onClick={leave}><Icon name="back" />Voltar ao site</a>}
      <Head title="Vamos começar?" text={app === "admin" ? "Entre na sua conta." : "Entre na sua conta ou crie uma agora."} />
      <div className={styles.choices}>
        <Button full className={styles.choice} onClick={() => go("entrar")} {...call}>Fazer login</Button>
        {app !== "admin" && <Button full variant="secondary" className={styles.choice} onClick={() => go("cadastro")} {...call}>Criar conta</Button>}
      </div>
    </div>
  );
}

export function LoginForm({ app, email, go, finish, onProgress, onFail }) {
  const mail = useField(isEmail, email);
  const pass = useField((v) => v.length > 0);
  const [known, setKnown] = useState(false);
  useEffect(() => setKnown(isKnown(app)), [app]);
  const [pick, setPick] = useState(null); // o mesmo e-mail e senha abrem duas contas
  const [refused, setRefused] = useState(null); // a chave de acesso não foi aceita
  const send = useSubmit("login", login, (data, me) => {
    if (me.escolher) { send.again(); return setPick({ ...data, kinds: me.escolher }); }
    if (me.duasEtapas) return go("codigo", data.email, "duasEtapas");
    if (me.confirmarEmail) return go("codigo", data.email, app || lastKind());
    if (me.tipo) return welcome(me, finish);
    // Criou a conta e não confirmou o e-mail: volta para o código.
    const open = DRAFTS.findIndex(([store]) => store.get()?.status === "email" && store.get().email === data.email.trim());
    if (open >= 0 && (!app || KINDS[open].id === app)) return go("codigo", data.email, KINDS[open].id);
    // Cadastro pela metade: continua de onde parou.
    const left = DRAFTS.find(([store, to]) => (!app || (to === "cadastro") === (app === "autonomo")) && store.isPending() && store.get().email === data.email.trim());
    if (left) return finish("Falta terminar seu cadastro.", left[1]);
    DRAFTS.forEach(([store]) => store.clear());
    finish(`Você entrou como ${data.email}.`, homeKind());
  }, onFail);
  useProgress((mail.valid + pass.valid) / 2, onProgress);
  // Quem ligou o rosto em Configurações vê a chave na mesma sugestão do teclado, ao lado da senha salva.
  const done = useRef(); done.current = (me) => welcome(me, finish);
  useEffect(() => {
    let on = true;
    if (isKnown(app)) canAutofill().then((ok) => ok && on && enterWithKey({ area: app, auto: true }).then((me) => on && done.current(me)).catch((e) => on && KEY_REFUSED.includes(e.code) && setRefused(e)));
    return () => { on = false; };
  }, [app]);
  const submit = (e) => {
    e.preventDefault();
    // O que vale é o que está nos campos: o preenchimento do aparelho pode não avisar a tela.
    const { email: address, password } = Object.fromEntries(new FormData(e.currentTarget));
    mail.set(address); pass.set(password); setRefused(null);
    if (isEmail(address) && password) return send.run({ email: address, password, app });
    mail.touch(); pass.touch(); onFail();
  };
  if (pick) return (
    <div className={styles.form}>
      <Head title="Qual conta?" text={<>Você tem duas contas com <strong>{pick.email}</strong></>} onBack={() => { setPick(null); send.clear(); }} />
      <div className={styles.choices}>
        {pick.kinds.map((kind, i) => <Button key={kind} full variant={i ? "secondary" : undefined} className={styles.choice} status={send.status === "idle" || pick.app === kind ? send.status : "idle"} disabled={send.status !== "idle"} doneLabel="Entrou" onClick={() => { setPick({ ...pick, app: kind }); send.run({ email: pick.email, password: pick.password, app: kind }); }}>{AREAS[kind]}</Button>)}
      </div>
      <Fail error={send.error} go={go} email={pick.email} />
    </div>
  );
  return (
    <form className={styles.form} onSubmit={submit} noValidate>
      {app !== "admin" && <Segmented label="Acesso" options={GATE} value="entrar" onChange={(id) => id !== "entrar" && go(id, mail.value)} />}
      <Head title="Bom te ver" />
      <TextField label="E-mail" type="email" name="email" id="email" autoCapitalize="none" autoCorrect="off" spellCheck={false} autoComplete={known ? "username webauthn" : "username"} maxLength={EMAIL_MAX} error={EMAIL_ERROR} {...mail.props} />
      <PasswordField label="Senha" name="password" id="current-password" autoComplete="current-password" maxLength={PASSWORD_MAX} error="Digite sua senha." {...pass.props} />
      <div className={styles.actions}>
        <Fail error={send.error || refused} go={go} email={mail.value} />
        <Button full type="submit" status={send.status} doneLabel="Entrou">Entrar</Button>
        <button type="button" className={styles.link} onClick={() => go("esqueci", mail.value)}>Esqueci a senha</button>
        <p className={styles.legal}>Ao entrar, você concorda com os <Doc href="/termos">Termos de uso</Doc> e a <Doc href="/privacidade">Política de privacidade</Doc>.</p>
      </div>
      {DEMO && <p className={styles.demo}>Demonstração: qualquer e-mail e senha entram. Para ver outros casos, use {DEMO_MAIL.two}, {DEMO_MAIL.steps}, {DEMO_MAIL.off} ou {DEMO_MAIL.left}.</p>}
    </form>
  );
}

export function RegisterForm({ app, email, go, onProgress, onFail }) {
  const [kind, setKind] = useState(app || "autonomo");
  // O site público manda ?tipo=empresa para já abrir na opção certa.
  useEffect(() => {
    if (!app && new URLSearchParams(window.location.search).get("tipo") === "empresa") setKind("empresa");
  }, [app]);
  const [accepted, setAccepted] = useState(false);
  const [terms, setTerms] = useState(false);
  const [tried, setTried] = useState(false);
  const worker = kind === "autonomo";
  const name = useField(worker ? isFullName : isName);
  const cpf = useField(isCpf, "", { format: maskCpf, size: CPF_SIZE });
  const cnpj = useField(isCnpj, "", { format: maskCnpj, size: CNPJ_SIZE });
  // O número é conferido na hora em que fica completo, antes de qualquer envio.
  const cpfCheck = useCheck(cpf.value, worker && cpf.valid, checkCpf);
  const cnpjCheck = useCheck(cnpj.value, !worker && cnpj.valid, checkCnpj);
  const [doc, check] = worker ? [cpf, cpfCheck] : [cnpj, cnpjCheck];
  const company = worker ? null : cnpjCheck.data;
  const filled = useRef("");
  const { set: setName } = name;
  useEffect(() => {
    if (!company) return;
    // Só troca o nome que veio da consulta, nunca o que a pessoa escreveu.
    const next = (company.fantasia || company.razao).slice(0, NAME_MAX).trim(), before = filled.current; // lido já: o React só troca o nome depois desta função
    setName((v) => (!v || v === before ? next : v));
    filled.current = next;
  }, [company, setName]);
  const mail = useField(isEmail, email);
  const pass = useField(isPassword);
  const send = useSubmit("register", register, later(() => {
    if (worker) workerDraft.start({ nome: name.value.trim(), email: mail.value.trim(), cpf: hideCpf(cpf.value) });
    else {
      // O endereço da Receita já vira a sugestão da primeira unidade.
      const { cep = "", ...place } = company?.endereco || {};
      const found = isCep(cep) ? { ...place, cep: maskCep(cep), cepVisto: maskCep(cep), cepLido: !!place.cidade } : {};
      companyDraft.start({ email: mail.value.trim(), cnpj: cnpj.value, razao: company?.razao || name.value.trim(), atividade: company?.atividade || "", nome: name.value.trim().slice(0, NAME_MAX), ...found });
    }
    go("codigo", mail.value, kind);
  }), onFail);
  const need = [{ valid: check.status === "ok", touch: doc.touch }, name, mail, pass];
  useProgress((need.filter((f) => f.valid).length + accepted + terms) / (need.length + 2), onProgress);
  const submit = (e) => {
    e.preventDefault();
    if (need.every((f) => f.valid) && accepted && terms) {
      return send.run({ kind, [worker ? "cpf" : "cnpj"]: doc.value, name: name.value, email: mail.value, password: pass.value, acceptedVersion: LEGAL_VERSION });
    }
    need.forEach((f) => f.touch()); setTried(true); onFail();
  };
  // O que a API recusou fica marcado no campo até a pessoa mudar o valor.
  const mailTaken = send.error?.campo === "email" ? send.error : null;
  const taken = [CPF_TAKEN, CNPJ_TAKEN].includes(check.error) || TAKEN.includes(send.error?.code);
  const docError = doc.valid ? check.error : doc.value.length < (worker ? CPF_SIZE : CNPJ_SIZE) ? `Digite o ${worker ? "CPF" : "CNPJ"} completo.` : `Este ${worker ? "CPF" : "CNPJ"} não existe. Confira os números.`;
  const nameField = <TextField key="nome" label={worker ? "Seu nome" : "Nome da empresa"} name="name" autoComplete={worker ? "name" : "organization"} maxLength={worker ? 80 : NAME_MAX} error={worker ? "Escreva nome e sobrenome." : "Escreva o nome da empresa."} {...name.props} />;
  return (
    <form className={styles.form} onSubmit={submit} noValidate>
      <Segmented label="Acesso" options={GATE} value="cadastro" onChange={(id) => id !== "cadastro" && go(id, mail.value)} />
      <Head title="Criar conta" />
      {!app && <Segmented label="Tipo de conta" options={KINDS} value={kind} onChange={(k) => { setKind(k); setName(""); setAccepted(false); setTried(false); }} />}
      <div className={styles.pair}>
        {worker && nameField}
        <TextField key={kind} {...doc.props} label={worker ? "CPF" : "CNPJ"} name={worker ? "cpf" : "cnpj"} inputMode={worker ? "numeric" : undefined} autoComplete="off"
          placeholder={worker ? "000.000.000-00" : "00.000.000/0000-00"} state={doc.valid ? STATE[check.status] : doc.props.state} error={docError}
          hint={check.status === "busy" ? "Conferindo..." : worker ? "Cada CPF tem uma conta só." : check.status === "ok" && !company ? "A consulta está fora do ar. Escreva o nome." : "Os dados vêm da Receita."} />
        {!worker && nameField}
      </div>
      {taken && !mailTaken && <Taken go={go} email={mail.value}>{worker ? "É seu? Entre ou recupere a senha." : "É a sua empresa? Entre ou recupere a senha."}</Taken>}
      {company && (
        <div key={company.razao} className={styles.company}>
          <BrandMark state="join" />
          <p><strong>{company.razao}</strong>{company.endereco.rua}{company.endereco.numero && `, ${company.endereco.numero}`}. {company.endereco.bairro}, {company.endereco.cidade}, {company.endereco.uf}<em>{company.atividade}</em></p>
        </div>
      )}
      <div className={styles.pair}>
        <TextField label="E-mail" type="email" name="email" id="new-email" autoCapitalize="none" autoCorrect="off" spellCheck={false} autoComplete="username" maxLength={EMAIL_MAX} {...mail.props} error={mailTaken?.message || EMAIL_ERROR} state={mailTaken ? "error" : mail.props.state} onChange={(e) => { if (mailTaken) send.clear(); mail.props.onChange(e); }} />
        <PasswordField meter label="Senha" name="new-password" id="new-password" autoComplete="new-password" hint={PASSWORD_ERROR} error={PASSWORD_ERROR} maxLength={PASSWORD_MAX} {...pass.props} />
      </div>
      {mailTaken && <Taken go={go} email={mail.value}>É seu? Entre ou recupere a senha.</Taken>}
      <Checkbox checked={accepted} onChange={setAccepted} error={tried && !accepted ? "Marque para continuar." : ""}>
        {worker
          ? "Entendo que trabalho por conta própria e cuido da minha segurança, do meu deslocamento e dos meus impostos."
          : "Entendo que o Ponto União conecta minha empresa a profissionais que trabalham por conta própria."}
      </Checkbox>
      <Checkbox checked={terms} onChange={setTerms} error={tried && !terms ? "Marque para continuar." : ""}>
        Li e aceito os <Doc href="/termos">Termos de uso</Doc> e a <Doc href="/privacidade">Política de privacidade</Doc>.
      </Checkbox>
      <div className={styles.actions}>
        <Fail error={send.error} quiet={!!mailTaken} go={go} email={mail.value} />
        <Button full type="submit" status={send.status} doneLabel="Conta criada">Criar conta</Button>
      </div>
      {DEMO && (worker
        ? <p className={styles.demo}>Demonstração: use o CPF {DEMO_CPF}. O {DEMO_TAKEN} mostra um que já tem conta; o {DEMO_OFF}, um suspenso; e {DEMO_MAIL.taken}, um e-mail em uso.</p>
        : <p className={styles.demo}>Demonstração: a consulta é real, use o CNPJ de uma empresa. O {DEMO_TAKEN_CNPJ} mostra um que já tem conta.</p>)}
    </form>
  );
}

export function ForgotForm({ app, email, go, onProgress, onFail }) {
  const mail = useField(isEmail, email);
  const send = useSubmit("sendCode", sendCode, later(() => go("codigo", mail.value, "senha")), onFail);
  useProgress(mail.valid ? 1 : Math.min(mail.value.length / 24, 0.6), onProgress);
  const submit = (e) => {
    e.preventDefault();
    if (mail.valid) return send.run({ email: mail.value, app });
    mail.touch(); onFail();
  };
  return (
    <form className={styles.form} onSubmit={submit} noValidate>
      <Head title="Esqueceu a senha?" text="Enviamos um código para você criar outra." onBack={() => go("entrar", mail.value)} />
      <TextField label="E-mail da conta" type="email" name="email" autoComplete="email" maxLength={EMAIL_MAX} error={EMAIL_ERROR} {...mail.props} />
      <div className={styles.actions}>
        <Fail error={send.error} go={go} email={mail.value} />
        <Button full type="submit" status={send.status} doneLabel="Enviado">Enviar código</Button>
      </div>
    </form>
  );
}

export function CodeForm({ app, email, reason, go, finish, onProgress, onFail }) {
  const [code, setCode] = useState("");
  const [left, setLeft] = useState(30);
  const [again, setAgain] = useState("idle"); // idle | busy | sent
  const [lost, setLost] = useState(null);
  const input = useRef(null);
  const check = useSubmit("verifyCode", verifyCode,
    (data, me) => later(() => {
      if (reason === "duasEtapas") return welcome(me, finish);
      if (reason === "senha") return go("nova", email, "senha");
      const kind = me.tipo || reason;
      keepKind(kind);
      const company = kind === "empresa";
      (company ? companyDraft : workerDraft).save({ status: "dados" });
      finish(company ? "E-mail confirmado. Agora, os dados da empresa." : "E-mail confirmado. Agora, seus dados.", company ? "cadastro/empresa" : "cadastro");
    })(),
    () => { setCode(""); onFail(); input.current?.focus(); });
  useProgress(code.length / 6, onProgress);

  useEffect(() => {
    if (left === 0) return;
    const t = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);

  const resend = async () => {
    setAgain("busy"); setLost(null); setCode(""); check.clear();
    try {
      await act("sendCode", sendCode, { email, reason, app });
      setAgain("sent"); setLeft(30); input.current?.focus();
    } catch (e) { setAgain("idle"); setLost(e); if (e.wait) setLeft(Math.ceil(e.wait / 1000)); onFail(); }
  };
  const [inbox, setInbox] = useState(false); // enquanto não há servidor de e-mail, o código está na caixa provisória
  useEffect(() => { let here = true; inboxOn().then((on) => here && setInbox(on)); return () => { here = false; }; }, []);
  const change = (v) => {
    setCode(v);
    if (v) check.clear();
    if (v.length === 6) check.run({ email, code: v, reason, app });
  };
  return (
    <form className={styles.form} onSubmit={(e) => { e.preventDefault(); if (code.length === 6) check.run({ email, code, reason, app }); }}>
      <Head title="Digite o código" text={<>Enviado para <strong>{email}</strong></>} onBack={() => go(reason === "senha" ? "esqueci" : reason === "duasEtapas" ? "entrar" : "cadastro", email)} />
      <CodeInput ref={input} value={code} onChange={change} error={check.error?.message} busy={check.status !== "idle"} done={check.status === "done"} />
      <div className={styles.actions}>
        <Button full type="submit" status={check.status} doneLabel="Confirmado">Confirmar</Button>
        <button type="button" className={styles.link} disabled={left > 0 || again === "busy"} onClick={resend}>
          {again === "busy" ? "Enviando..." : left > 0 ? `Reenviar em ${span(left)}` : "Reenviar código"}
        </button>
        {inbox && <a className={styles.inbox} href="/caixa-de-entrada" target="_blank" rel="noopener"><Icon name="mail" />Ver o código na caixa de entrada<span className="sr-only"> (abre em outra aba)</span></a>}
        {lost && <p className={styles.fail} role="alert">{lost.message}</p>}
        {again === "sent" && <p className={styles.wait} role="status">Enviamos outro código. Só o mais novo vale.</p>}
      </div>
      {TAKEN.includes(check.error?.code) && <Taken go={go} email={email}>É seu? Entre ou recupere a senha.</Taken>}
      {DEMO && <p className={styles.demo}>Demonstração: nenhum e-mail é enviado. Use {DEMO_CODE}. O {DEMO_OLD} mostra um código vencido; outro número, o erro.</p>}
    </form>
  );
}

export function NewPasswordForm({ email, go, finish, onProgress, onFail }) {
  const pass = useField(isPassword);
  const again = useField((v) => v.length > 0 && v === pass.value);
  const send = useSubmit("resetPassword", resetPassword, () => finish("Sua senha foi trocada. Os outros aparelhos saíram da conta."), onFail);
  useProgress((pass.valid + (pass.valid && again.valid)) / 2, onProgress);
  const submit = (e) => {
    e.preventDefault();
    if (pass.valid && again.valid) return send.run({ email, password: pass.value });
    pass.touch(); again.touch(); onFail();
  };
  return (
    <form className={styles.form} onSubmit={submit} noValidate>
      <Head title="Crie outra senha" />
      {/* Diz ao aparelho de qual conta é a senha nova, para trocar a que ele guardou. */}
      <input className="sr-only" type="email" name="email" autoComplete="username" value={email} readOnly tabIndex={-1} aria-hidden="true" />
      <PasswordField meter label="Nova senha" name="new-password" id="new-password" autoComplete="new-password" hint={PASSWORD_ERROR} error={PASSWORD_ERROR} maxLength={PASSWORD_MAX} {...pass.props} />
      <PasswordField label="Repita a senha" name="repeat-password" autoComplete="new-password" error="As senhas estão diferentes." {...again.props} />
      <div className={styles.actions}>
        <Fail error={send.error} go={go} email={email} />
        <Button full type="submit" status={send.status} doneLabel="Salva">Salvar senha</Button>
      </div>
    </form>
  );
}
