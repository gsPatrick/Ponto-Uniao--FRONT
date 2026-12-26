"use client";
/**
 * O passo de decidir, igual em toda página: a pergunta, o motivo em botões prontos, o que acontece depois e o botão.
 *   reasons  [[id, nome, depois?]]. "Outro" abre um campo curto. `depois` troca a lista de consequências quando o motivo muda o resultado
 *   after    [frases] do que acontece ao confirmar. Obrigatório
 *   onRun    ({ id, text, senha }) => promessa. `text` é o motivo por extenso: vai para a API e para o registro
 *   ready    false trava o botão enquanto falta algo dos children
 */
import { useState } from "react";
import Button from "@/components/atoms/Button/Button";
import Chips from "@/components/molecules/Chips/Chips";
import PasswordField from "@/components/molecules/PasswordField/PasswordField";
import TextField from "@/components/molecules/TextField/TextField";
import Problem from "@/components/app/Problem/Problem";
import useAction from "@/hooks/useAction";
import { notify } from "@/lib/notify";
import { After, detail as styles } from "./Detail";

const OTHER = "outro";
export default function Decide({ children, ask = "Por quê?", reasons = [], other = true, min = 10, after, action, done, password = false, ready = true, onRun, onBack, onDone }) {
  const [picked, setPicked] = useState(""), [note, setNote] = useState(""), [senha, setSenha] = useState(""), { run, status, problem } = useAction();
  const reason = reasons.find(([id]) => id === picked), text = picked === OTHER ? note.trim() : reason?.[1] || "", short = picked === OTHER && note.trim().length < min;
  const can = ready && (!reasons.length || (picked && !short)) && (!password || senha);
  const send = async () => { if (!can || !(await run(() => onRun({ id: picked, text, senha })))) return; notify(done); onDone(); };
  return (
    <form className={styles.ask} onSubmit={(e) => { e.preventDefault(); send(); }}>
      {children}
      {reasons.length > 0 && <div className={styles.reasons}><h3>{ask}</h3><Chips label={ask} options={[...reasons.map(([id, name]) => [id, name]), ...(other ? [[OTHER, "Outro motivo"]] : [])]} value={picked} onChange={setPicked} /></div>}
      {picked === OTHER && <TextField label="Conte em poucas palavras" value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} hint={short ? `Pelo menos ${min} letras.` : "Fica no registro."} />}
      {password && <PasswordField label="Sua senha" autoComplete="current-password" value={senha} onChange={(e) => setSenha(e.target.value)} />}
      <After items={reason?.[2] || after} />
      <Problem problem={problem} onRetry={send} />
      <div className={styles.foot}>
        <Button full type="submit" status={status} disabled={!can} className={can ? "" : styles.off}>{action}</Button>
        {onBack && <Button full variant="secondary" onClick={onBack}>Voltar</Button>}
      </div>
    </form>
  );
}
