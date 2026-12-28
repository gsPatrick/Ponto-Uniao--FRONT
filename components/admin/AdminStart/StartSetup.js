"use client";
/**
 * As perguntas do primeiro acesso do admin, uma por vez: só o que falta para abrir. O que pular continua em Primeiros passos.
 * only: abre uma só, a partir da página. Os campos e as regras são os mesmos de Sistema, e salvar passa pelo mesmo caminho, com histórico.
 */
import { useEffect, useRef, useState } from "react";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import { Amount, Rule, Toggle } from "@/components/admin/Kit";
import { Field } from "@/components/admin/AdminSystem/topics/Contacts";
import Problem from "@/components/app/Problem/Problem";
import shell from "@/components/app/Terms/Terms.module.css";
import bar from "@/components/app/Guide/Guide.module.css";
import PasswordField from "@/components/molecules/PasswordField/PasswordField";
import TextField from "@/components/molecules/TextField/TextField";
import useAction from "@/hooks/useAction";
import useContentDraft from "@/hooks/useContentDraft";
import useRuleDraft, { joinDrafts } from "@/hooks/useRuleDraft";
import useStart from "@/hooks/useStart";
import { PLACED } from "@/lib/admin/ruleTopics";
import { missingOf } from "@/lib/admin/start";
import { digits, maskCnpj, maskPhone } from "@/lib/validate";
import styles from "./AdminStart.module.css";

const LOOK = Object.fromEntries(PLACED.map(({ topic, own, show, ...r }) => [r.id, r]));
const TEXT = {
  empresa: ["Quem é a empresa?", "Igual ao cartão do CNPJ. Aparece nos termos, nas faturas e nos comprovantes."],
  contato: ["Como falam com você?", "Preencha pelo menos um. O que ficar vazio não aparece para ninguém."],
  dados: ["Quem cuida dos dados das pessoas?", "Pode ser você. O nome e o e-mail aparecem na Política de Privacidade."],
  pix: ["Onde você recebe?", "A empresa vê estes dados ao pedir uma recarga. Confira com calma: o dinheiro vai para esta chave."],
  taxas: ["Quanto você ganha?", "Já vem com uma sugestão. Quem trabalha não vê a taxa da empresa."],
  valores: ["Quanto paga cada função?", "É o valor que a pessoa recebe por hora. Desligue as que não vai usar agora."],
};
const phone = (v) => maskPhone(v.replace(/^55(?=\d{10,11}$)/, ""));

/** Cada passo desenha os campos e diz o que ainda falta neles. */
const STEPS = {
  empresa: ({ texts }) => {
    const v = texts.value("empresa"), put = (k) => (x) => texts.set("empresa", { ...v, [k]: x });
    return <><Field id="razao" icon="doc" name="Razão social" value={v.razao} onChange={put("razao")} /><Field id="cnpj" icon="shield" name="CNPJ" value={v.cnpj} show={maskCnpj} keep={(x) => maskCnpj(x).replace(/[^A-Z0-9]/g, "")} onChange={put("cnpj")} /><Field id="sede" icon="home" name="Endereço da sede" value={v.endereco} onChange={put("endereco")} /></>;
  },
  contato: ({ texts }) => {
    const v = texts.value("contatos"), put = (k) => (x) => texts.set("contatos", { ...v, [k]: x });
    return <><Field id="whatsapp" brand="whatsapp" name="WhatsApp" value={v.whatsapp} show={phone} keep={(x) => digits(x).slice(0, 13)} inputMode="tel" onChange={put("whatsapp")} /><Field id="email" icon="mail" name="E-mail do suporte" value={v.email} type="email" inputMode="email" onChange={put("email")} /><Field id="horario" icon="clock" name="Horário de atendimento" value={v.horario} empty="Por exemplo: de segunda a sexta, das 9h às 18h." onChange={put("horario")} /></>;
  },
  dados: ({ texts }) => {
    const v = texts.value("privacidade"), put = (k) => (x) => texts.set("privacidade", { ...v, [k]: x });
    return <><Field id="encarregado" icon="user" name="Nome" value={v.encarregado} onChange={put("encarregado")} /><Field id="email" icon="mail" name="E-mail" value={v.email} type="email" inputMode="email" onChange={put("email")} /></>;
  },
  pix: ({ rules }) => {
    const v = rules.value("PAY_TO"), put = (k) => (e) => rules.set("PAY_TO", { ...v, [k]: e.target.value });
    return <><TextField label="Chave Pix" hint="CPF, CNPJ, e-mail, celular ou chave aleatória." value={v.chave} maxLength={120} autoComplete="off" onChange={put("chave")} /><TextField label="Nome de quem recebe" hint="Como aparece no banco." value={v.titular} maxLength={120} autoComplete="off" onChange={put("titular")} /><TextField label="Banco" hint="Pode ficar vazio." value={v.banco} maxLength={120} autoComplete="off" onChange={put("banco")} /></>;
  },
  taxas: ({ rules }) => <div>{["COMPANY_FEE", "PAYOUT_DAY", "ADVANCE_FEE"].map((id) => <Rule key={id} draft={rules} {...LOOK[id]} />)}</div>,
  valores: ({ rules }) => {
    const list = rules.value("ROLES"), put = (id, patch) => rules.set("ROLES", list.map((r) => { if (r.id !== id) return r; const { inactive, ...rest } = { ...r, ...patch }; return inactive ? { ...rest, inactive } : rest; }));
    return <ul className={styles.roles}>{list.map((r) => <li key={r.id} className={r.inactive ? styles.off : ""}><strong>{r.name}</strong>{!r.inactive && <Amount label={`Valor da hora, ${r.name}`} value={r.rate} unit="R$" min={1} max={1000} step={0.01} onChange={(rate) => put(r.id, { rate })} />}<Toggle label={r.name} value={!r.inactive} onChange={(on) => put(r.id, { inactive: !on })} /></li>)}</ul>;
  },
};

export default function StartSetup({ only, onDone }) {
  const { list, mark } = useStart(), texts = useContentDraft("comecar"), rules = useRuleDraft("comecar"), { run, status, problem, clear } = useAction();
  const [asks, setAsks] = useState(only ? [only] : null), [at, setAt] = useState(0), [senha, setSenha] = useState(""), [tried, setTried] = useState(false);
  const ref = useRef(null), title = useRef(null);
  // A lista fecha uma vez: responder a uma pergunta não pode mudar o número das outras.
  useEffect(() => { if (!asks && list) setAsks(missingOf(list).filter((x) => x.ask).map((x) => x.id)); }, [asks, list]);
  const none = asks?.length === 0, open = asks?.length > 0;
  useEffect(() => { if (none) onDone(); }, [none]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!open) return; const el = ref.current; if (!el.open) el.showModal(); return () => el.close(); }, [open]);
  useEffect(() => { title.current?.focus(); }, [at, open]);
  if (!open) return null;

  const id = asks[at], [ask, why] = TEXT[id], Step = STEPS[id], draft = joinDrafts(texts, rules), changed = draft.changes.length > 0;
  const firm = texts.value("empresa"), talk = texts.value("contatos"), care = texts.value("privacidade"), pay = rules.value("PAY_TO");
  const lacks = { empresa: !(firm.razao.trim() && firm.cnpj && firm.endereco.trim()) && "Preencha os três campos.", contato: !(talk.whatsapp || talk.email || talk.telefone) && "Preencha o WhatsApp ou o e-mail.", dados: !(care.encarregado.trim() && care.email.trim()) && "Preencha o nome e o e-mail.", pix: !(pay.chave.trim() && pay.titular.trim()) && "Preencha a chave e o nome de quem recebe." }[id];
  const wrong = lacks || draft.problem || (changed && draft.password && !senha && "Digite a sua senha para salvar.");
  const next = () => { setTried(false); clear(); if (at + 1 < asks.length) setAt(at + 1); else onDone(); };
  const skip = () => { texts.undo(); rules.undo(); next(); };
  const leave = () => { texts.undo(); rules.undo(); onDone(); };
  const send = async () => {
    setTried(true);
    if (wrong) return;
    if (changed && !(await run(() => draft.onSave({ text: "Primeiros passos do sistema", senha })))) return;
    if (["taxas", "valores"].includes(id)) mark(id);
    next();
  };
  return (
    <dialog ref={ref} className={shell.root} aria-labelledby="comecar-pergunta" onCancel={(e) => { e.preventDefault(); leave(); }}>
      <div className={shell.body}>
        <header className={shell.head}>
          <BrandMark key={at} state="join" />
          <div>
            <h2>Prepare o sistema</h2>
            <p>{only ? "Dá para mudar depois, em Sistema." : "Só o que falta para abrir. O que você pular fica em Primeiros passos."}</p>
            {asks.length > 1 && <ol className={bar.bar} aria-label={`Passo ${at + 1} de ${asks.length}`}>{asks.map((a, i) => <li key={a} className={i <= at ? bar.past : ""} />)}</ol>}
          </div>
        </header>
        <form className={shell.side} noValidate onSubmit={(e) => { e.preventDefault(); send(); }}>
          <div key={id} className={shell.main}>
            <div className={bar.ask}><h3 ref={title} id="comecar-pergunta" tabIndex={-1}>{ask}</h3><p>{why}</p></div>
            <Step texts={texts} rules={rules} />
            {changed && draft.password && <PasswordField label="Sua senha" autoComplete="current-password" value={senha} onChange={(e) => setSenha(e.target.value)} />}
            {tried && wrong && <p className={styles.wrong} role="alert">{wrong}</p>}
            <Problem problem={problem} onRetry={send} />
          </div>
          <div className={`${shell.acts} ${bar.stick}`}>
            <Button full type="submit" status={status}>{changed || lacks ? "Salvar" : "Está certo"}</Button>
            <Button full variant="quiet" onClick={skip}>Agora não</Button>
          </div>
        </form>
      </div>
    </dialog>
  );
}
