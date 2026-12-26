"use client";
/**
 * TipsWall: mural de dicas da equipe. Só a equipe publica; a pessoa reage e pode sugerir.
 * Fica em settings.mural: { reacoes: { dica: reação }, dicas: [{ id, texto, data, situacao, motivo }] }.
 */
import { useId, useState } from "react";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import Chips from "@/components/molecules/Chips/Chips";
import Paged from "@/components/molecules/Paged/Paged";
import { Card } from "@/components/worker/WorkerEarnings/parts";
import useSettings from "@/hooks/useSettings";
import { useRules } from "@/services/rules";
import { LIVE } from "@/lib/api";
import { partOn } from "@/lib/parts";
import Problem from "@/components/app/Problem/Problem";
import useAction from "@/hooks/useAction";
import { shortDate } from "@/lib/missions";
import { notify } from "@/lib/notify";
import { act } from "@/services/act";
import { useConfig } from "@/services/config";
import { sendTip, withdrawTip } from "@/services/profile";
import { REACTIONS, SUBJECTS } from "./tips";
import styles from "./WorkerCommunity.module.css";

const LEAST = 10;
const PAGE = 4;
/** O que a equipe decidiu. Publicada, continua sem o nome de quem mandou. */
const STATE = { publicada: "No mural, sem o seu nome.", recusada: "Não entrou no mural. Só você vê." };
const READING = "A equipe ainda vai ler. Só você vê.";
const subject = (id) => SUBJECTS.find(([s]) => s === id)[1];

export default function TipsWall() {
  const id = useId();
  const [{ mural }, save] = useSettings();
  const { values } = useRules();
  const { apoio } = useConfig();
  const on = partOn("comunidade", values); // desligada: as dicas ficam para ler, e só
  const [about, setAbout] = useState("todas");
  const [text, setText] = useState("");
  const { reacoes = {}, dicas = [] } = mural || {};
  const set = (change) => save("mural", { ...mural, reacoes, dicas, ...change });
  const react = (tip, kind) => { const { [tip]: old, ...rest } = reacoes; set({ reacoes: old === kind ? rest : { ...rest, [tip]: kind } }); };
  const ready = text.trim().length >= LEAST;
  const mail = useAction();
  const back = useAction();
  const send = async () => {
    if (!ready) return notify(`Escreva pelo menos ${LEAST} letras.`);
    if (!(await mail.run(() => act("sendTip", sendTip, text.trim())))) return;
    setText("");
    notify("Sugestão registrada.");
  };
  const drop = async (d) => { if (await back.run(() => act("withdrawTip", withdrawTip, d.id))) notify("Sugestão retirada."); };
  return (
    <div className={styles.screen}>
      <Chips label="Assunto" options={SUBJECTS} value={about} onChange={setAbout} />
      <ul key={about} className={styles.wall}>
        {apoio.dicas.filter((t) => about === "todas" || t.about === about).map((t, i) => (
          <li key={t.id} style={{ "--i": Math.min(i, 6) }}>
            <p className={styles.from}><BrandMark key={reacoes[t.id] || "sem"} state={reacoes[t.id] ? "join" : "empty"} />{subject(t.about)}</p>
            <h2>{t.title}</h2>
            <p>{t.text}</p>
            <div className={styles.react} role="group" aria-label={`Sua reação a ${t.title}`}>
              {REACTIONS.map(([kind, name]) => <button key={kind} type="button" disabled={!on} aria-pressed={reacoes[t.id] === kind} onClick={() => react(t.id, kind)}>{name}</button>)}
            </div>
          </li>
        ))}
      </ul>
      <div className={styles.cols}>
        {on && <Card title="Tem uma dica?">
          <form className={styles.form} onSubmit={(e) => { e.preventDefault(); send(); }}>
            <label htmlFor={id}>Conte o que funciona para você</label>
            <textarea id={id} rows={3} maxLength={280} value={text} onChange={(e) => setText(e.target.value)} />
            <p className={styles.note}>Não coloque nomes, telefones nem dados de lojas.</p>
            <Problem problem={mail.problem} onRetry={send} />
            <Button type="submit" status={mail.status} aria-disabled={!ready}>Sugerir dica</Button>
          </form>
        </Card>}
        <Card title="Suas sugestões">
          {dicas.length ? (
            <Paged items={dicas} size={PAGE} label="Páginas de sugestões">{(part) => <ul className={styles.mine}>
              {part.map((d) => <li key={d.id}><div><p>{d.texto}</p><p className={styles.note}>Enviada em {shortDate(d.data)}. {STATE[d.situacao] || READING}{d.motivo && ` ${d.motivo}`}</p></div><button type="button" onClick={() => drop(d)}>Retirar<span className="sr-only"> sugestão de {shortDate(d.data)}</span></button></li>)}
            </ul>}</Paged>
          ) : <p>As que você mandar ficam aqui. Nada vai para o mural sem a equipe ler antes.</p>}
          <Problem problem={back.problem} />
          {!LIVE && <p className={styles.note}>Demonstração: as dicas são de exemplo, ninguém recebe as sugestões ainda e as suas reações ficam só neste aparelho.</p>}
        </Card>
      </div>
    </div>
  );
}
