"use client";
/**
 * Regras: ver, trocar e saber quem trocou. O que a pessoa digita fica aqui até salvar, mesmo mudando de aba.
 * base é a versão que estava na tela na primeira mudança: se outra pessoa salvar no meio, a API recusa e nada se perde.
 */
import { useMemo, useState } from "react";
import Button from "@/components/atoms/Button/Button";
import { PageHead } from "@/components/app/Page/Page";
import { Dock, Tabs, useTab } from "@/components/equipe/Kit/Kit";
import { when } from "@/lib/equipe/say";
import { count } from "@/lib/missions";
import { previewRules, useRules } from "@/services/rules";
import History from "./History";
import PayTo from "./PayTo";
import Review from "./Review";
import Roles from "./Roles";
import Texts from "./Texts";
import Values from "./Values";

const TABS = [{ id: "valores", name: "Regras" }, { id: "funcoes", name: "Funções e valor da hora" }, { id: "receber", name: "Dados para receber" }, { id: "textos", name: "Dúvidas e termos" }, { id: "historico", name: "Histórico" }];
/** draft: { [regra]: valor }. ROLES guarda só as funções mexidas, e PAY_TO só os campos. */
const join = (draft, now) => ({ ...draft, ...(draft.ROLES && { ROLES: now.ROLES.map((r) => ({ ...r, ...draft.ROLES[r.id] })) }) });

export default function Rules() {
  const rules = useRules(), at = useTab(TABS);
  const [draft, setDraft] = useState({});
  const [base, setBase] = useState(null);
  const [review, setReview] = useState(false);
  const values = useMemo(() => join(draft, rules.values), [draft, rules.values]);
  const look = useMemo(() => previewRules({ base: base ?? rules.version, values }), [base, rules.version, values]);
  const change = (patch) => { setBase((b) => b ?? rules.version); setDraft((d) => ({ ...d, ...patch, ...(patch.ROLES && { ROLES: { ...d.ROLES, ...patch.ROLES } }), ...(patch.PAY_TO && { PAY_TO: { ...d.PAY_TO, ...patch.PAY_TO } }) })); };
  const drop = () => { setDraft({}); setBase(null); };
  const undo = (id) => setDraft(({ [id]: _, ...rest }) => rest);
  const n = look.mudou.length;
  const shared = { now: rules.values, draft, values, change, undo };
  return (
    <>
      <PageHead title="Regras" text={rules.version > 1 ? `Versão ${rules.version}, de ${when(rules.updatedAt).toLowerCase()}. ${rules.reason}` : "Versão 1, com os valores iniciais."} />
      <Tabs tabs={TABS} at={at} label="Partes das regras" />
      {at === "valores" && <Values {...shared} />}
      {at === "funcoes" && <Roles {...shared} />}
      {at === "receber" && <PayTo {...shared} />}
      {at === "textos" && <Texts now={rules.values} />}
      {at === "historico" && <History now={rules.values} onBack={(patch) => { change(patch); setReview(true); }} />}
      {n > 0 && <Dock title={count(n, "mudança", "mudanças")} text="Ainda não valem."><Button onClick={() => setReview(true)}>Revisar</Button><Button variant="secondary" onClick={drop}>Descartar</Button></Dock>}
      {review && <Review look={look} values={values} base={base} onBase={setBase} onSaved={drop} onClose={() => setReview(false)} />}
    </>
  );
}
