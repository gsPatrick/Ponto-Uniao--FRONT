"use client";
/**
 * As perguntas do primeiro acesso do admin, uma por vez: só o que falta para abrir. Todas são obrigatórias; quem não é dono não vê.
 * only: abre uma só, a partir da página. Os campos e as regras são os mesmos de Sistema, e salvar passa pelo mesmo caminho, com histórico.
 */
import { useEffect, useRef, useState } from "react";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import RoleArt from "@/components/atoms/RoleArt/RoleArt";
import { Amount, Rule, Toggle } from "@/components/admin/Kit";
import CompanyFields from "@/components/admin/AdminSystem/topics/CompanyFields";
import { Field } from "@/components/admin/AdminSystem/topics/Contacts";
import OpenHours from "@/components/admin/AdminSystem/topics/OpenHours";
import PixFields from "@/components/admin/AdminSystem/topics/PixFields";
import Problem from "@/components/app/Problem/Problem";
import shell from "@/components/app/Terms/Terms.module.css";
import bar from "@/components/app/Guide/Guide.module.css";
import { focusWrong, leftText } from "@/components/app/Guide/focusWrong";
import { locked } from "@/components/app/Guide/locked";
import PasswordField from "@/components/molecules/PasswordField/PasswordField";
import useAction from "@/hooks/useAction";
import useContentDraft from "@/hooks/useContentDraft";
import useRuleDraft, { joinDrafts } from "@/hooks/useRuleDraft";
import useStart from "@/hooks/useStart";
import { contactProblem } from "@/lib/admin/content";
import { payLacks } from "@/lib/admin/payTo";
import { PLACED } from "@/lib/admin/ruleTopics";
import { missingOf } from "@/lib/admin/start";
import { digits, isCnpj, maskPhone } from "@/lib/validate";
import { iOwn, useOwners } from "@/services/admin/owners";
import styles from "./AdminStart.module.css";

const LOOK = Object.fromEntries(PLACED.map(({ topic, own, show, ...r }) => [r.id, r]));
const TEXT = {
  empresa: ["Quem é a empresa?", "Digite o CNPJ, e buscamos o nome e o endereço na Receita. Aparecem nos termos, nas faturas e nos comprovantes."],
  contato: ["Como falam com você?", "As pessoas e as empresas veem estes dados no site, no aplicativo e nos e-mails."],
  dados: ["Quem cuida dos dados das pessoas?", "Pode ser você. O nome e o e-mail aparecem na Política de Privacidade."],
  pix: ["Onde você recebe?", "A empresa vê estes dados ao pedir uma recarga. Confira com calma: o dinheiro vai para esta chave."],
  taxas: ["Quanto você ganha?", "Já vem com uma sugestão. Quem trabalha não vê a taxa da empresa."],
  valores: ["Quanto paga cada função?", "É o valor que a pessoa recebe por hora. Desligue as que não vai usar agora."],
};
const phone = (v) => maskPhone(v.replace(/^55(?=\d{10,11}$)/, ""));

const blank = (v) => !String(v ?? "").trim(), care = (k, v, empty) => (blank(v) ? empty : contactProblem(k, v)), only = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v));
/** O que falta em cada passo, campo a campo: { campo: aviso }. Tudo que se pergunta aqui é obrigatório. */
export const LACKS = {
  empresa: ({ empresa: v }) => only(!isCnpj(v.cnpj) ? { cnpj: v.cnpj ? "Confira o CNPJ." : "Digite o CNPJ." } : { razao: blank(v.razao) && "Escreva a razão social.", endereco: blank(v.endereco) && "Escreva o endereço da sede." }),
  contato: ({ contatos: v }) => only({ whatsapp: care("whatsapp", v.whatsapp, "Digite o WhatsApp com DDD."), email: care("email", v.email, "Digite o e-mail do suporte."), horario: blank(v.horario) && "Escolha pelo menos um dia." }),
  dados: ({ privacidade: v }) => only({ encarregado: String(v.encarregado ?? "").trim().length < 3 && "Escreva o nome da pessoa.", email: care("email", v.email, "Digite o e-mail dessa pessoa.") }),
  pix: ({ pay }) => payLacks(pay),
  valores: ({ roles }) => only({ ligada: roles.every((r) => r.inactive) && "Ligue pelo menos uma função." }),
};
/** Cada passo desenha os campos. err(campo): o aviso dele, depois que a pessoa tentou salvar. */
const STEPS = {
  empresa: ({ texts, lacks }) => { const v = texts.value("empresa"); return <CompanyFields short value={v} lacks={lacks} onChange={(x) => texts.set("empresa", { ...v, ...x })} />; },
  contato: ({ texts, lacks, err }) => {
    const v = texts.value("contatos"), put = (k) => (x) => texts.set("contatos", { ...v, [k]: x });
    return <><Field id="whatsapp" brand="whatsapp" name="WhatsApp" value={v.whatsapp} show={phone} keep={(x) => digits(x).slice(0, 13)} inputMode="tel" onChange={put("whatsapp")} {...err("whatsapp")} /><Field id="email" icon="mail" name="E-mail do suporte" value={v.email} type="email" inputMode="email" onChange={put("email")} {...err("email")} /><OpenHours value={v.horario} wrong={lacks.horario} onChange={put("horario")} /></>;
  },
  dados: ({ texts, err }) => {
    const v = texts.value("privacidade"), put = (k) => (x) => texts.set("privacidade", { ...v, [k]: x });
    return <><Field id="encarregado" icon="user" name="Nome" value={v.encarregado} onChange={put("encarregado")} {...err("encarregado")} /><Field id="email" icon="mail" name="E-mail" value={v.email} type="email" inputMode="email" onChange={put("email")} {...err("email")} /></>;
  },
  pix: ({ rules, texts, lacks }) => { const v = rules.value("PAY_TO"); return <PixFields value={v} firm={texts.value("empresa")} lacks={lacks} onChange={(x) => rules.set("PAY_TO", { ...v, ...x })} />; },
  taxas: ({ rules }) => <div>{["COMPANY_FEE", "PAYOUT_DAY", "ADVANCE_FEE"].map((id) => <Rule key={id} draft={rules} {...LOOK[id]} />)}</div>,
  valores: ({ rules, lacks }) => {
    const list = rules.value("ROLES"), put = (id, patch) => rules.set("ROLES", list.map((r) => { if (r.id !== id) return r; const { inactive, ...rest } = { ...r, ...patch }; return inactive ? { ...rest, inactive } : rest; }));
    return <ul className={styles.roles} data-falta={lacks.ligada ? "" : undefined}>{list.map((r) => <li key={r.id} className={r.inactive ? styles.off : ""}><span className={styles.art}><RoleArt role={r.id} /></span><strong>{r.name}</strong>{!r.inactive && <Amount label={`Valor da hora, ${r.name}`} value={r.rate} unit="R$" min={1} max={1000} step={0.01} onChange={(rate) => put(r.id, { rate })} />}<Toggle label={r.name} value={!r.inactive} onChange={(on) => put(r.id, { inactive: !on })} /></li>)}</ul>;
  },
};

const BAD_PASS = ["senha-incorreta", "pede-senha"];
export default function StartSetup({ only: one, onDone }) {
  const { list, mark } = useStart(), owners = useOwners(), texts = useContentDraft("comecar"), rules = useRuleDraft("comecar"), { run, status, problem, clear } = useAction();
  const [asks, setAsks] = useState(one ? [one] : null), [at, setAt] = useState(0), [senha, setSenha] = useState(""), [known, setKnown] = useState(false), [tried, setTried] = useState(false);
  const ref = useRef(null), title = useRef(null);
  // A lista fecha uma vez: responder a uma pergunta não pode mudar o número das outras. Quem não é dono não responde pela empresa.
  useEffect(() => { if (!asks && list && owners.length) setAsks(iOwn(owners) ? missingOf(list).filter((x) => x.ask).map((x) => x.id) : []); }, [asks, list, owners]);
  const none = asks?.length === 0, open = asks?.length > 0;
  useEffect(() => { if (none) onDone(); }, [none]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!open) return; const el = ref.current; if (!el.open) el.showModal(); return () => el.close(); }, [open]);
  useEffect(() => { title.current?.focus(); }, [at, open]);
  if (!open) return null;

  const id = asks[at], [ask, why] = TEXT[id], Step = STEPS[id], draft = joinDrafts(texts, rules), changed = draft.changes.length > 0;
  const missing = LACKS[id]?.({ empresa: texts.value("empresa"), contatos: texts.value("contatos"), privacidade: texts.value("privacidade"), pay: rules.value("PAY_TO"), roles: rules.value("ROLES") }) ?? {}, count = Object.keys(missing).length;
  // A senha aceita uma vez vale até o fim das perguntas: a API confere de novo em cada uma.
  const asksPass = changed && draft.password && !known, badPass = BAD_PASS.includes(problem?.code) ? problem.text : tried && asksPass && !senha ? "Digite a sua senha para salvar." : "";
  const lacks = tried ? missing : {}, err = (k) => (lacks[k] ? { state: "error", error: lacks[k] } : {});
  const go = (to) => { setTried(false); clear(); if (to < asks.length) setAt(to); else onDone(); };
  const drop = () => { texts.undo(); rules.undo(); };
  const send = async () => {
    setTried(true);
    if (count || draft.problem || (asksPass && !senha)) return focusWrong(ref.current);
    if (changed && !(await run(async () => { try { await draft.onSave({ text: "Primeiros passos do sistema", senha }); } catch (e) { if (BAD_PASS.includes(e.code)) setKnown(false); throw e; } }))) return focusWrong(ref.current); // recusado: o aviso pode estar atrás dos botões
    if (changed && draft.password) setKnown(true);
    if (["taxas", "valores"].includes(id)) mark(id);
    go(at + 1);
  };
  return (
    <dialog ref={ref} className={shell.root} aria-labelledby="comecar-pergunta" {...(one ? { onCancel: (e) => { e.preventDefault(); drop(); onDone(); } } : locked)}>
      <div className={shell.body}>
        <header className={shell.head}>
          <BrandMark key={at} state="join" />
          <div>
            <h2>Prepare o sistema</h2>
            <p>{one ? "Dá para mudar depois, em Sistema." : "É o que falta para abrir. Preencha todos os campos. Dá para mudar depois, em Sistema."}</p>
            {asks.length > 1 && <ol className={bar.bar} aria-label={`Passo ${at + 1} de ${asks.length}`}>{asks.map((a, i) => <li key={a} className={i <= at ? bar.past : ""} />)}</ol>}
          </div>
        </header>
        <form className={shell.side} noValidate onSubmit={(e) => { e.preventDefault(); send(); }}>
          <div key={id} className={shell.main}>
            <div className={bar.ask}><h3 ref={title} id="comecar-pergunta" tabIndex={-1}>{ask}</h3><p>{why}</p></div>
            <Step texts={texts} rules={rules} lacks={lacks} err={err} />
            {asksPass && <PasswordField label="Sua senha" autoComplete="current-password" value={senha} hint="A mesma que você usa para entrar." state={badPass ? "error" : "idle"} error={badPass} onChange={(e) => { setSenha(e.target.value); clear(); }} />}
            {tried && count > 0 && <p className={bar.left} role="alert">{missing.ligada || leftText(count)}</p>}
            {tried && !count && draft.problem && <p className={bar.left} role="alert">{draft.problem}</p>}
            {!BAD_PASS.includes(problem?.code) && <Problem problem={problem} onRetry={send} />}
          </div>
          <div className={`${shell.acts} ${bar.stick} ${one || at ? "" : bar.must}`}>
            <Button full type="submit" status={status}>{changed || count ? "Salvar" : "Está certo"}</Button>
            {(one || at > 0) && <Button full variant="quiet" onClick={() => { drop(); if (one) onDone(); else go(at - 1); }}>Voltar</Button>}
          </div>
        </form>
      </div>
    </dialog>
  );
}
