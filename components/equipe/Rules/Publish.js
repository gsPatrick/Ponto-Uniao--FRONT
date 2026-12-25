"use client";
/** Publicar os termos: a versão nova, o resumo para cada área e o que falta preencher. Depois disso, todos aceitam de novo. */
import { useState } from "react";
import Button from "@/components/atoms/Button/Button";
import Problem from "@/components/app/Problem/Problem";
import Sheet from "@/components/molecules/Sheet/Sheet";
import TextField from "@/components/molecules/TextField/TextField";
import { Done, Effect, Note, Part, Text } from "@/components/equipe/Kit/Kit";
import useAction from "@/hooks/useAction";
import { gapsIn, keysOf, nextVersion, partsOf, SIZE, TEXTS, wrongKeys } from "@/lib/equipe/texts";
import { count } from "@/lib/missions";
import { dropDrafts, publishTexts, teamAct } from "@/services/equipe/actions";
import styles from "./Texts.module.css";

const LAW = TEXTS.filter((t) => t.law), AREAS = [["autonomo", "Para quem trabalha"], ["empresa", "Para a empresa"]];
export default function Publish({ textos, now, onClose }) {
  const [sum, setSum] = useState({ autonomo: ["", ""], empresa: ["", ""] });
  const [asked, setAsked] = useState(false);
  const [done, setDone] = useState("");
  const { run, status, problem, clear } = useAction();
  const next = nextVersion(textos.versao);
  const gaps = LAW.flatMap((t) => [[t.name, partsOf(textos[t.id]).reduce((n, s) => n + gapsIn(s).length, 0)]]).filter(([, n]) => n);
  const changed = LAW.flatMap((t) => partsOf(textos[t.id]).filter((s) => textos.rascunho.includes(`${t.id}:${s.id}`)).map((s) => [t.name, s.title]));
  const bad = AREAS.flatMap(([id]) => wrongKeys(sum[id], keysOf(now, id === "empresa").map((k) => k.id)));
  const empty = AREAS.some(([id]) => sum[id].some((t) => !t.trim()));
  const set = (id, i, v) => { clear(); setSum((s) => ({ ...s, [id]: s[id].map((t, j) => (j === i ? v : t)) })); };
  const save = async () => { setAsked(true); if (empty || bad.length) return; if (await run(() => teamAct("saveText", publishTexts, next, sum))) setDone(next); };
  const drop = async (close) => { if (await run(() => teamAct("saveText", dropDrafts))) close(); };
  return (
    <Sheet title={done ? "Termos" : "Publicar os termos"} onClose={onClose}>
      {(close) => done ? <Done title="Termos publicados" text={`A versão ${done} vale a partir de agora. Todos aceitam de novo quando abrirem o aplicativo.`} onClose={close} /> : (
        <>
          <Effect title="O que muda" lines={changed} />
          {gaps.length > 0 ? (
            <>
              <Effect title="Falta preencher" lines={gaps.map(([k, n]) => [k, count(n, "parte", "partes")])}><p>O que está entre [[ ]] precisa ser trocado pelo texto certo antes de publicar.</p></Effect>
              <Note>O rascunho continua guardado.</Note>
              <Problem problem={problem} onRefresh={clear} />
              <Button full onClick={close}>Voltar para os textos</Button>
            </>
          ) : (
            <>
              <Effect lines={[["Versão", textos.versao, next], ["Quem já usa", "Aceita de novo ao abrir"]]} />
              {AREAS.map(([id, name]) => <Part key={id} title={name}><TextField tight label="O que mudou" value={sum[id][0]} maxLength={SIZE.change[0]} autoComplete="off" onChange={(e) => set(id, 0, e.target.value)} /><Text label="Explique em poucas palavras" value={sum[id][1]} max={SIZE.change[1]} onChange={(v) => set(id, 1, v)} /></Part>)}
              {asked && (empty || bad.length > 0) && <p className={styles.miss} role="alert">{empty ? "Conte o que mudou para as duas áreas." : `${bad[0]} não existe. Corrija para publicar.`}</p>}
              <Problem problem={problem} onRetry={save} onRefresh={clear} />
              <Button full status={status} onClick={save}>Publicar a versão {next}</Button>
            </>
          )}
          <Button full variant="quiet" onClick={() => drop(close)}>Descartar o rascunho</Button>
        </>
      )}
    </Sheet>
  );
}
