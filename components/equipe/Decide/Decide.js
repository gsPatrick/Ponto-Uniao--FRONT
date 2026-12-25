"use client";
/** Decide: escolher, escrever o motivo, ver o que vai acontecer e confirmar. Serve para tudo que a equipe responde com um texto. */
import { useState } from "react";
import Button from "@/components/atoms/Button/Button";
import AttachField, { pasteInto } from "@/components/app/Support/AttachField";
import Problem from "@/components/app/Problem/Problem";
import { ATTACH_EACH } from "@/lib/attach";
import { Note, Text } from "@/components/equipe/Kit/Kit";
import useAction from "@/hooks/useAction";
import { teamAct } from "@/services/equipe/actions";
import styles from "./Decide.module.css";

export const MIN = 10;
/**
 * options: [{ id, name, text }]. effect(escolha): o quadro do que muda. need(escolha): se o motivo é obrigatório.
 * files: anexos da resposta (useAttachments). Com um anexo pronto, o texto pode ficar vazio.
 * extra(escolha): campos próprios; ready(escolha): se eles estão certos. run(escolha, motivo) faz; onDone(escolha, motivo) só depois do sucesso.
 */
export default function Decide({ name, options, label = "Motivo", hint = "A pessoa vai ler.", button, effect, need = () => true, extra, files, ready = () => true, run: work, onDone, onLost, onChange }) {
  const [pick, setPick] = useState(options.length === 1 ? options[0].id : "");
  const [why, setWhy] = useState("");
  const [asked, setAsked] = useState(false);
  const { run, status, problem, clear } = useAction();
  const alone = files?.ready.length > 0 && !why.trim(), held = !!files && (files.waiting || files.failed);
  const short = need(pick) && !alone && why.trim().length < MIN;
  const send = async () => {
    setAsked(true);
    if (!pick || held || short || !ready(pick)) return;
    if (await run(() => teamAct(name, work, pick, why.trim()))) onDone(pick, why.trim());
  };
  const choose = (id) => { setPick(id); setAsked(false); clear(); onChange?.(id); };
  return (
    <form className={styles.root} onSubmit={(e) => { e.preventDefault(); send(); }}>
      {options.length > 1 && (
        <fieldset className={styles.options}><legend className="sr-only">Sua decisão</legend>
          {options.map((o) => <label key={o.id} className={pick === o.id ? styles.on : ""}><input type="radio" name={name} className="sr-only" checked={pick === o.id} onChange={() => choose(o.id)} /><i aria-hidden="true" /><span><strong>{o.name}</strong>{o.text}</span></label>)}
        </fieldset>
      )}
      {pick && extra?.(pick, asked)}
      {pick && need(pick) && <Text label={label} hint={hint} value={why} onChange={setWhy} onPaste={files && pasteInto(files)} />}
      {pick && files && <><AttachField files={files} disabled={status !== "idle"} />{!files.note && <Note>Até {ATTACH_EACH} anexos por mensagem.</Note>}</>}
      {pick && effect?.(pick)}
      {asked && (!pick ? <p className={styles.miss} role="alert">Escolha uma das opções.</p> : short && !held && <p className={styles.miss} role="alert">Escreva pelo menos {MIN} letras{files ? ", ou envie um anexo" : ""}.</p>)}
      <Problem problem={problem} onRetry={send} onRefresh={onLost || clear} />
      <Button full type="submit" status={status}><span className={styles.wrap}>{typeof button === "function" ? button(pick) : button}</span></Button>
    </form>
  );
}
