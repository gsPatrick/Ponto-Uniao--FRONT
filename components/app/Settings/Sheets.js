"use client";
/** Folhas das configurações: editar um dado, escrever ao suporte e novidades. */
import { useId, useState } from "react";
import Button from "@/components/atoms/Button/Button";
import Sheet from "@/components/molecules/Sheet/Sheet";
import TextField from "@/components/molecules/TextField/TextField";
import { notify } from "@/lib/notify";
import { today } from "@/lib/missions";
import { useShell } from "@/components/app/AppShell/AppShell";
import useSettings from "@/hooks/useSettings";
import useAction from "@/hooks/useAction";
import Problem from "@/components/app/Problem/Problem";
import { VERSION } from "@/components/app/OldApp/version";
import AttachField, { pasteInto } from "@/components/app/Support/AttachField";
import useAttachments from "@/components/app/Support/useAttachments";
import { mustSave } from "@/services/account";
import { act } from "@/services/act";
import styles from "./Sheets.module.css";

/** Um dado que salva direto. E-mail e celular do autônomo têm a folha deles, em Perfil: pedem senha e código. */
export function EditSheet({ item, value, onSave, onClose }) {
  const { run, status, problem } = useAction();
  const [text, setText] = useState(value);
  const [tried, setTried] = useState(false);
  const clean = text.trim();
  // Vazio apaga o dado, menos onde ele é obrigatório.
  const need = item.need || ["telefone", "email", "endereco", "pix"].includes(item.id);
  const valid = clean ? (item.check ? item.check(clean) : clean.length >= (item.min || 2)) : !need;
  const send = async (close) => {
    setTried(true);
    if (!valid) return;
    if (await run(async () => mustSave(await act("saveField", onSave, item.id, clean)))) { notify("Salvo."); close(); }
  };
  return (
    <Sheet title={item.name} onClose={onClose}>
      {(close) => (
        <form className={styles.form} noValidate onSubmit={(e) => { e.preventDefault(); send(close); }}>
          <TextField label={item.name} type={item.input || "text"} value={text} maxLength={item.max || 120} autoFocus
            hint={item.text} error={item.error || "Escreva pelo menos 2 letras."} state={tried && !valid ? "error" : "idle"}
            onChange={(e) => { setText(e.target.value); setTried(false); }} />
          <Problem problem={problem} onRetry={() => send(close)} />
          <Button full type="submit" status={status}>Salvar</Button>
        </form>
      )}
    </Sheet>
  );
}

const SUBJECTS = {
  autonomo: {
    suporte: ["Pagamento", "Cadastro", "Aplicativo", "Outro assunto"],
    problema: ["Horas erradas", "Falta de segurança", "Fui maltratado", "A loja cancelou"],
  },
  empresa: {
    suporte: ["Pagamento", "Cadastro", "Aplicativo", "Outro assunto"],
    problema: ["Ninguém reservou", "A pessoa não veio", "Horas erradas", "Conduta ou segurança"],
  },
};
export function SupportSheet({ kind, where = "", onClose }) {
  const id = useId();
  const { area } = useShell();
  const [, , store] = useSettings();
  const { run, status, problem } = useAction();
  const [subject, setSubject] = useState("");
  const [text, setText] = useState("");
  const files = useAttachments();
  const ready = subject && text.trim().length > 9 && !files.waiting && !files.failed;
  const open = () => mustSave(store.save({ chamados: [{ id: Date.now(), tipo: kind, assunto: subject, texto: text.trim(), onde: where, data: today(), ...(files.ready.length && { anexos: files.ready }) }, ...store.get().chamados] }));
  const send = async (close) => { if (ready && await run(() => act("openTicket", open))) { files.sent(); notify("Pedido enviado. Acompanhe em Ajuda."); close(); } };
  return (
    <Sheet title={kind === "problema" ? "Relatar problema" : "Falar com o suporte"} onClose={onClose}>
      {(close) => (
        <form className={styles.form} onSubmit={(e) => { e.preventDefault(); send(close); }}>
          {where && <p>{where}</p>}
          <div className={styles.subjects} role="group" aria-label="Assunto">
            {SUBJECTS[area][kind].map((s) => <button key={s} type="button" aria-pressed={s === subject} onClick={() => setSubject(s)}>{s}</button>)}
          </div>
          <div className={styles.area}>
            <label htmlFor={id}>O que aconteceu?</label>
            <textarea id={id} rows={5} maxLength={800} value={text} onChange={(e) => setText(e.target.value)} onPaste={pasteInto(files)} />
          </div>
          <AttachField files={files} disabled={status !== "idle"} />
          <Problem problem={problem} onRetry={() => send(close)} />
          <Button full type="submit" status={status} disabled={!ready} className={ready ? "" : styles.off}>Enviar</Button>
          <p className={styles.note}>{subject && text.trim().length > 9 ? "Você acompanha a resposta em Ajuda. Demonstração: ninguém recebe ainda." : "Escolha um assunto e escreva pelo menos 10 letras."}</p>
        </form>
      )}
    </Sheet>
  );
}

const NEWS = {
  autonomo: ["Início com a missão do momento e a sua semana.", "Check-in e check-out com o código da loja.", "Menu do seu jeito, no computador e no celular.", "Preferências que escolhem quais missões aparecem.", "Pedidos de suporte com conversa e situação."],
  empresa: ["Linha do dia com cada missão no próprio horário.", "Horas confirmadas de toda a equipe em um toque.", "Unidades e gestores em um lugar só.", "Limite de gasto por mês.", "Pedidos de suporte com conversa e situação."],
};
export const NewsSheet = ({ onClose }) => {
  const { area } = useShell();
  return (
  <Sheet title="Novidades" onClose={onClose}>
    <p className={styles.version}>Versão {VERSION}</p>
    <ul className={styles.news}>
      {NEWS[area].map((n) => <li key={n}>{n}</li>)}
    </ul>
  </Sheet>
  );
};
