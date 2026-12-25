"use client";
/** O antes e o depois, o motivo e a senha quando troca para onde o dinheiro vai. Se outra pessoa salvou no meio, mostra o que mudou e guarda o que foi digitado. */
import { useState } from "react";
import Link from "next/link";
import { toCheck } from "@/lib/equipe/texts";
import useTeam from "@/lib/equipe/useTeam";
import Button from "@/components/atoms/Button/Button";
import Problem from "@/components/app/Problem/Problem";
import PasswordField from "@/components/molecules/PasswordField/PasswordField";
import Sheet from "@/components/molecules/Sheet/Sheet";
import { Done, Effect, Note, Text } from "@/components/equipe/Kit/Kit";
import useAction from "@/hooks/useAction";
import { ruleName, ruleText } from "@/lib/equipe/ruleText";
import { saveRules, teamAct } from "@/services/equipe/actions";
import { rulesNow } from "@/services/rules";

const SHORT = 3; // o mesmo mínimo da API
const line = (m) => [ruleName(m.regra, m.item, m), ruleText(m.regra, m.antes, m.item), ruleText(m.regra, m.depois, m.item)];
export default function Review({ look, values, base, onBase, onSaved, onClose }) {
  const [reason, setReason] = useState("");
  const [password, setPassword] = useState("");
  const [rival, setRival] = useState(null);
  const [asked, setAsked] = useState(false);
  const [done, setDone] = useState(0);
  const { run, status, problem, clear } = useAction();
  const [check, setCheck] = useState([]);
  const { textos } = useTeam(), old = toCheck(textos, rulesNow().values, values);
  const { mudou, erro, needsPassword, meanwhile } = look;
  const other = rival || (meanwhile.length ? meanwhile : null);
  const both = other?.filter((o) => mudou.some((m) => m.regra === o.regra && m.item === o.item)) || [];
  const save = async () => {
    setAsked(true);
    if (erro || reason.trim().length < SHORT || (needsPassword && !password)) return;
    let made;
    const work = async () => { try { made = await saveRules({ base, values, reason: reason.trim(), password }); } catch (e) { if (e.code === "regra-mudou") setRival(e.mudou); throw e; } };
    if (await run(() => teamAct("publishRules", work))) { setCheck(old); setDone(made.version); onSaved(); }
  };
  const keep = () => { onBase(rulesNow().version); setRival(null); clear(); };
  return (
    <Sheet title={done ? "Regras" : "Antes e depois"} onClose={onClose}>
      {(close) => done ? <Done title="Regras salvas" text={`A versão ${done} vale a partir de agora. O que já existe continua como estava.`} onClose={close}>{check.length > 0 && <Effect title="Confira"><p>Estes textos foram reescritos por vocês e podem citar o valor de antes.</p>{check.map((t) => <p key={t.id}><Link href={`/equipe/regras?aba=textos&texto=${t.id}`} onClick={close}>{t.name}</Link></p>)}</Effect>}</Done> : !mudou.length ? <><p>Nada mudou em relação às regras de agora.</p><Button full onClick={close}>Voltar</Button></> : (
        <>
          <Effect title="O que muda" lines={mudou.map(line)} />
          <Note>Vale para o que for feito a partir de agora. O que já existe continua como estava.</Note>
          {other && <Effect title="Outra pessoa salvou enquanto você editava" lines={other.map(line)}><p>{both.length ? "Vocês mexeram na mesma regra. Se continuar, fica o seu valor." : "São outras regras. As suas mudanças continuam aqui."}</p><Button full variant="secondary" onClick={keep}>Manter as minhas mudanças</Button></Effect>}
          {old.length > 0 && <Effect title="Confira depois"><p>{old.map((t) => t.name).join(", ")}: vocês reescreveram estes textos, e eles podem citar o valor de antes.</p></Effect>}
          <Text label="Motivo da troca" hint="Fica no histórico, só para a equipe." value={reason} onChange={setReason} max={300} />
          {asked && reason.trim().length < SHORT && <p role="alert" style={{ color: "var(--bad)", fontWeight: 600 }}>Conte o motivo da troca.</p>}
          {needsPassword && <PasswordField label="Sua senha" hint="Pedimos porque muda para onde as empresas pagam." autoComplete="current-password" value={password} onChange={(e) => { setPassword(e.target.value); clear(); }} state={asked && !password ? "error" : "idle"} error="Digite a sua senha." />}
          {erro && <p role="alert" style={{ color: "var(--bad)", fontWeight: 600 }}>{ruleName(erro.rule)}: {erro.text}</p>}
          <Problem problem={problem} onRetry={save} onRefresh={clear} />
          <Button full status={status} onClick={save}>Salvar as regras</Button>
        </>
      )}
    </Sheet>
  );
}
