"use client";
/** Folhas do Perfil: sobre você, documento, conquistas, contestar avaliação e como a loja vê. */
import { useState } from "react";
import Avatar from "@/components/atoms/Avatar/Avatar";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import Problem from "@/components/app/Problem/Problem";
import Chips from "@/components/molecules/Chips/Chips";
import Sheet from "@/components/molecules/Sheet/Sheet";
import useAction from "@/hooks/useAction";
import { LIVE } from "@/lib/api";
import { role, shortDate } from "@/lib/missions";
import { notify } from "@/lib/notify";
import { grade, presence, seals } from "@/lib/worker";
import { choices } from "@/lib/config/listas";
import { act } from "@/services/act";
import { useConfig } from "@/services/config";
import { contestReview, saveProfile } from "@/services/profile";
import badges, { GROUPS } from "./badges";
import { freeRoles } from "./sealData";
import styles from "./Sheets.module.css";

export function AboutSheet({ settings, onClose }) {
  const { opcoes, desligados, limites } = useConfig();
  const [bio, setBio] = useState(settings.bio);
  const [did, setDid] = useState(settings.experiencias);
  const [way, setWay] = useState(settings.transporte);
  const { run, status, problem } = useAction();
  const left = limites.apresentacao - bio.length; // negativo: o limite diminuiu depois, e o texto antigo não é cortado
  // Vai só o que mudou: o texto antigo, maior do que o limite de agora, seria recusado.
  const changed = Object.fromEntries(Object.entries({ bio: bio.trim(), experiencias: did, transporte: way }).filter(([k, v]) => String(v) !== String(settings[k])));
  const send = async (close) => {
    if (left < 0 && "bio" in changed) return notify(`A apresentação pode ter até ${limites.apresentacao} letras.`);
    if (Object.keys(changed).length && !(await run(() => act("saveProfile", saveProfile, changed)))) return;
    notify("Perfil salvo.");
    close();
  };
  return (
    <Sheet title="Sobre você" onClose={onClose}>
      {(close) => (
        <>
          <label className={styles.field}><strong>Apresentação</strong>
            <textarea rows={4} maxLength={Math.max(limites.apresentacao, settings.bio.length)} value={bio} placeholder="Por exemplo: gosto de atender bem e chego sempre antes da hora." onChange={(e) => setBio(e.target.value)} />
            <span className={styles.note}>{left >= 0 ? `${left} ${left === 1 ? "letra restante" : "letras restantes"}.` : `Agora cabem até ${limites.apresentacao} letras. Encurte antes de salvar.`} Não coloque telefone nem endereço.</span></label>
          <div className={styles.field}><h3>Já trabalhou com</h3><Chips label="Experiência" all="Ainda nada" options={choices(opcoes.experiencias, settings.experiencias)} value={did} onChange={(v) => (v.length > Math.max(limites.experiencias, did.length) ? notify(`Escolha até ${limites.experiencias}.`) : setDid(v))} /></div>
          <div className={styles.field}><h3>Como costuma ir</h3><Chips label="Transporte" options={choices(opcoes.transporte, settings.transporte, desligados.transporte)} value={way} onChange={(v) => setWay(v === way ? "" : v)} /></div>
          <Problem problem={problem} onRetry={() => send(close)} />
          <Button full status={status} onClick={() => send(close)}>Salvar</Button>
        </>
      )}
    </Sheet>
  );
}

const KINDS = [["todas", "Todas"], ["sim", "Conquistadas"], ["nao", "Faltam"]];
export function BadgesSheet({ data, settings, onClose }) {
  const [show, setShow] = useState("todas");
  const all = badges(data, settings);
  const list = all.filter((b) => show === "todas" || b.ok === (show === "sim"));
  const got = all.filter((b) => b.ok).length;
  return (
    <Sheet title="Conquistas" onClose={onClose}>
      <div className={styles.sum} style={{ "--v": got / all.length }}><p><strong>{got}</strong> de {all.length} conquistadas</p><i aria-hidden="true" /></div>
      <Chips label="Quais conquistas" options={KINDS} value={show} onChange={setShow} />
      {GROUPS.filter((g) => list.some((b) => b.group === g)).map((g) => (
        <section key={`${g}${show}`} className={styles.badges}>
          <h3>{g}</h3>
          <ul>
            {list.filter((b) => b.group === g).map((b) => (
              <li key={b.name} className={b.ok ? styles.got : ""} style={{ "--v": b.now / b.max }}>
                <BrandMark state={b.ok ? "join" : "empty"} />
                <div><strong>{b.name}</strong><p>{b.text}</p>{!b.ok && <><i aria-hidden="true" /><span>{b.left}</span></>}</div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </Sheet>
  );
}

export function ContestSheet({ review, onClose }) {
  const { motivos, limites } = useConfig();
  const [reason, setReason] = useState(null);
  const [text, setText] = useState("");
  const { run, status, problem } = useAction();
  const send = async (close) => {
    if (!reason) return notify("Escolha um motivo.");
    if (!(await run(() => act("contestReview", contestReview, review, reason, text.trim())))) return;
    notify("Pedido registrado.");
    close();
  };
  return (
    <Sheet title="Contestar avaliação" onClose={onClose}>
      {(close) => (
        <>
          <p>{role(review.role).name}, {review.place}, {shortDate(review.date)}. {`${review.stars}\u00a0de\u00a05\u00a0estrelas.`}</p>
          <div className={styles.field}><h3>O que aconteceu?</h3><Chips label="Motivo" options={motivos.nota} value={reason} onChange={setReason} /></div>
          <label className={styles.field}><strong>Conte mais, se quiser</strong><textarea rows={4} maxLength={limites.contestacaoDaNota} value={text} onChange={(e) => setText(e.target.value)} /></label>
          <Problem problem={problem} onRetry={() => send(close)} />
          <Button full status={status} aria-disabled={!reason} onClick={() => send(close)}>Enviar</Button>
          {!LIVE && <p className={styles.note}>Demonstração: fica só neste aparelho e ninguém recebe ainda.</p>}
        </>
      )}
    </Sheet>
  );
}

export function PublicSheet({ data, settings, name, onClose }) {
  const [first, ...rest] = name.trim().split(/\s+/);
  const short = rest.length ? `${first} ${rest.at(-1)[0]}.` : first;
  const free = freeRoles(data);
  const won = seals(data).filter((s) => s.ok);
  const { rate, isNew } = presence(data);
  return (
    <Sheet title="Como a loja vê" onClose={onClose}>
      <div className={styles.card}>
        <Avatar name={name} src={settings.fotoLojas ? settings.foto : ""} />
        <h3>{short}</h3>
        <dl><div><dt>Nota</dt><dd>{grade(data.worker)}</dd></div><div><dt>Missões</dt><dd>{data.worker.done.toLocaleString("pt-BR")}</dd></div><div><dt>Presença</dt><dd>{isNew ? "–" : `${Math.round(rate * 100)}%`}</dd></div></dl>
      </div>
      {settings.bio && <p>{settings.bio}</p>}
      <div className={styles.field}><h3>Funções</h3><p>{free.map((r) => r.name).join(", ")}</p></div>
      {won.length > 0 && <div className={styles.field}><h3>Conquistas</h3><p>{won.map((s) => s.name).join(", ")}</p></div>}
      {settings.experiencias.length > 0 && <div className={styles.field}><h3>Já trabalhou com</h3><p>{settings.experiencias.join(", ")}</p></div>}
      <p className={styles.note}>Telefone, endereço, documentos e chave Pix não aparecem aqui.{!settings.fotoLojas && " Sua foto está escondida em Privacidade."}</p>
    </Sheet>
  );
}
