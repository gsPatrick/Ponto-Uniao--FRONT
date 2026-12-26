"use client";
/** Entrar na Comunidade, mudar o que aparece e publicar. */
import { useId, useState } from "react";
import Button from "@/components/atoms/Button/Button";
import Switch from "@/components/atoms/Switch/Switch";
import Problem from "@/components/app/Problem/Problem";
import Chips from "@/components/molecules/Chips/Chips";
import PhotoPick from "@/components/molecules/PhotoPick/PhotoPick";
import Sheet from "@/components/molecules/Sheet/Sheet";
import useAction from "@/hooks/useAction";
import { wrongText } from "@/lib/community";
import { notify } from "@/lib/notify";
import { act } from "@/services/act";
import { HIDDEN, publish, saveThere } from "@/services/community";
import styles from "./Talk.module.css";

/** Campo de escrever, com a conta de letras. Passar do limite não corta: diz quanto sobra. */
export function Text({ label, max, rows, value, wrong, hint, onChange }) {
  const id = useId(), Tag = rows ? "textarea" : "input", over = value.trim().length > max;
  return (
    <div className={styles.field}>
      <label htmlFor={id}>{label}</label>
      <Tag id={id} rows={rows} value={value} aria-invalid={!!wrong || over} aria-describedby={`${id}-n`} onChange={(e) => onChange(e.target.value)} />
      <p id={`${id}-n`} className={`${styles.note} ${wrong || over ? styles.bad : ""}`}><span role={wrong ? "alert" : undefined}>{wrong || hint}</span><span>{value.trim().length} de {max}</span></p>
    </div>
  );
}
const SHOW = [["foto", "Minha foto"], ["lugar", "Bairro ou cidade"], ["funcoes", "Funções que já fiz"], ["conquistas", "Conquistas"], ["pontos", "Pontos da Comunidade"]];

export function JoinSheet({ settings, me, name, config: c, onClose }) {
  const [f, setF] = useState(() => me.perfil || { nome: name.slice(0, c.limites.nome), lugar: "", apresentacao: "", mostra: HIDDEN });
  const [wrong, setWrong] = useState({});
  const save = useAction(), l = c.limites;
  const set = (k, v) => { setF((x) => ({ ...x, [k]: v })); setWrong((w) => ({ ...w, [k]: "" })); };
  const go = async (close) => {
    const bad = { nome: wrongText(f.nome, l.nome, 2), lugar: f.lugar.trim() && wrongText(f.lugar, l.lugar), apresentacao: f.apresentacao.trim() && wrongText(f.apresentacao, l.apresentacao) };
    setWrong(bad);
    if (Object.values(bad).some(Boolean) || !(await save.run(() => act("saveCommunity", saveThere, f)))) return;
    notify(me.dentro ? "Perfil atualizado." : "Você está na Comunidade.");
    close();
  };
  return (
    <Sheet title={me.dentro ? "Seu perfil na Comunidade" : "O que você quer mostrar"} onClose={onClose}>
      {(close) => (
        <form className={styles.form} onSubmit={(e) => { e.preventDefault(); go(close); }}>
          <p>{c.aviso}</p>
          <Text label="Nome que aparece" max={l.nome} value={f.nome} wrong={wrong.nome} hint="Pode ser um apelido." onChange={(v) => set("nome", v)} />
          <Text label="Sobre você, se quiser" rows={2} max={l.apresentacao} value={f.apresentacao} wrong={wrong.apresentacao} onChange={(v) => set("apresentacao", v)} />
          <div className={styles.show} role="group" aria-label="O que mais aparece">
            {SHOW.map(([k, n]) => <Switch key={k} label={n} checked={f.mostra[k]} onChange={(v) => set("mostra", { ...f.mostra, [k]: v })} />)}
          </div>
          {f.mostra.foto && !settings.foto && <p className={styles.note}>Você ainda não tem foto. Quando colocar uma no Perfil, ela aparece aqui.</p>}
          {f.mostra.lugar && <Text label="Bairro ou cidade" max={l.lugar} value={f.lugar} wrong={wrong.lugar} hint="Sem rua nem número." onChange={(v) => set("lugar", v)} />}
          <Problem problem={save.problem} onRetry={() => go(close)} />
          <Button type="submit" status={save.status} full>{me.dentro ? "Salvar" : "Entrar na Comunidade"}</Button>
        </form>
      )}
    </Sheet>
  );
}
export function ComposeSheet({ config: c, onClose }) {
  const [text, setText] = useState("");
  const [about, setAbout] = useState(c.assuntos[0][0]);
  const [photo, setPhoto] = useState(null);
  const [wrong, setWrong] = useState("");
  const send = useAction();
  const go = async (close) => {
    const bad = wrongText(text, c.limites.publicacao);
    setWrong(bad);
    if (bad || !(await send.run(() => act("publishPost", publish, { assunto: about, texto: text, foto: photo?.src })))) return;
    notify(c.publicacaoPassaAntes ? "Enviada. A equipe lê antes de aparecer." : "Publicada.");
    close();
  };
  return (
    <Sheet title="Nova publicação" onClose={onClose}>
      {(close) => (
        <form className={styles.form} onSubmit={(e) => { e.preventDefault(); go(close); }}>
          <Text label="O que você quer contar?" rows={5} max={c.limites.publicacao} value={text} wrong={wrong} onChange={(v) => { setText(v); setWrong(""); }} />
          <Chips label="Assunto" options={c.assuntos} value={about} onChange={setAbout} />
          {c.comFoto && <PhotoPick label="Foto, se quiser" hint="Não mostre clientes, documentos nem outras pessoas sem elas deixarem." value={photo} onPick={setPhoto} />}
          {photo && <button type="button" className={styles.link} onClick={() => setPhoto(null)}>Tirar a foto da publicação</button>}
          {c.publicacaoPassaAntes && <p className={styles.note}>A equipe lê antes de aparecer.</p>}
          <Problem problem={send.problem} onRetry={() => go(close)} />
          <Button type="submit" status={send.status} full>Publicar</Button>
        </form>
      )}
    </Sheet>
  );
}
