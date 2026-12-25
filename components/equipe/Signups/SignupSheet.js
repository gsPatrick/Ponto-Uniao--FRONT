"use client";
/** Um cadastro: dados, documentos e a resposta. A correção pede só o que a equipe marcar. */
import { useState } from "react";
import Button from "@/components/atoms/Button/Button";
import Checkbox from "@/components/atoms/Checkbox/Checkbox";
import { Row, Rows } from "@/components/app/Page/Page";
import Sheet from "@/components/molecules/Sheet/Sheet";
import Decide from "@/components/equipe/Decide/Decide";
import { Done, Effect, Facts, Marks, Note, Part } from "@/components/equipe/Kit/Kit";
import { SIGNUP, when } from "@/lib/equipe/say";
import { answerSignup } from "@/services/equipe/actions";
import Paper from "./Paper";

const WAYS = [{ id: "aprovado", name: "Aprovar", text: "A conta abre na hora." }, { id: "corrigir", name: "Pedir correção", text: "Troca só o que você marcar." }, { id: "recusado", name: "Recusar", text: "Para dados falsos ou de outra pessoa." }];
const SAID = { aprovado: "Cadastro aprovado", corrigir: "Correção pedida", recusado: "Cadastro recusado" };
const LATER = { aprovado: "Sim", corrigir: "Só depois da correção", recusado: "Não" };

export default function SignupSheet({ c, next, onNext, onClose }) {
  const [paper, setPaper] = useState(null);
  const [bad, setBad] = useState([]);
  const [done, setDone] = useState("");
  const shop = c.area === "empresa", waits = c.situacao === "analise" && !done;
  const work = (pick, why) => answerSignup(c, pick, pick === "aprovado" ? {} : pick === "recusado" ? { motivo: why } : { motivos: Object.fromEntries(bad.map((id) => [id, why])) });
  const toggle = (id) => (on) => setBad((l) => (on ? [...l, id] : l.filter((x) => x !== id)));
  return (
    <Sheet title={done ? "Cadastro" : c.nome} onClose={onClose}>
      {(close) => done ? <Done title={SAID[done]} text={`${c.nome} já pode ver a resposta.`} onClose={close}>{next && <Button full variant="secondary" onClick={() => onNext(next)}>Próximo cadastro</Button>}</Done> : (
        <>
          <Facts items={[["Enviou em", when(c.enviadoEm)], ["Situação", waits ? "" : SIGNUP[c.situacao][1]], ["Motivo", c.motivo], ...c.dados]} />
          <Part title="Documentos"><Rows>{c.docs.map((d) => <Row key={d.id} title={d.name} text={c.motivos[d.id]}><button type="button" onClick={() => setPaper(d)}>Ver<span className="sr-only">, {d.name}</span></button></Row>)}</Rows></Part>
          {c.revisao && waits && <Note>Discordou da resposta anterior e pediu para você olhar de novo.</Note>}
          {waits && <Decide name="signup" options={WAYS} hint={shop ? "A empresa vai ler." : "A pessoa vai ler."} need={(w) => w !== "aprovado"} button={(w) => WAYS.find((x) => x.id === w)?.name || "Responder"} ready={(w) => w !== "corrigir" || bad.length > 0}
            extra={(w, asked) => w === "corrigir" && <Marks title="O que precisa trocar?" error={asked && !bad.length && "Marque pelo menos um documento."}>{c.docs.map((d) => <Checkbox key={d.id} checked={bad.includes(d.id)} onChange={toggle(d.id)}>{d.name}</Checkbox>)}</Marks>}
            effect={(w) => <Effect lines={[["Cadastro", "Em análise", { corrigir: "Esperando correção" }[w] || SIGNUP[w][1]], [shop ? "Pode publicar missões" : "Pode reservar missões", LATER[w]]]} />} run={work} onDone={setDone} />}
          {paper && <Paper doc={paper} nome={c.nome} dados={c.dados} onClose={() => setPaper(null)} />}
        </>
      )}
    </Sheet>
  );
}
