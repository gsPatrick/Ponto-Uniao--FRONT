"use client";
/**
 * Valor retido: um ganho que passa por análise antes de entrar no Pix.
 * HoldCard avisa no Resumo, HoldList marca no Extrato e HoldSheet explica e recebe a contestação.
 */
import { useId, useState } from "react";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import RoleArt from "@/components/atoms/RoleArt/RoleArt";
import Sheet from "@/components/molecules/Sheet/Sheet";
import Problem from "@/components/app/Problem/Problem";
import useAction from "@/hooks/useAction";
import { LIVE } from "@/lib/api";
import { dayName, dayShort, role, sentence, shortDate } from "@/lib/missions";
import { notify } from "@/lib/notify";
import { act } from "@/services/act";
import { useConfig } from "@/services/config";
import { appealHold, demoHold, releaseHold } from "@/services/missions";
import { List, Money, part } from "./parts";
import styles from "./Holds.module.css";

export const isHeld = (h) => !["liberado", "descontado"].includes(h.stage);
const STAGE = { analise: "Em análise", contestado: "Contestação em análise", liberado: "Liberado", descontado: "Terminou com desconto" };
const NEXT = (advance) => ({
  analise: ["Alguém da equipe confere o que foi registrado na missão.", `Enquanto isso, o valor não entra no Pix${advance ? " e não pode ser antecipado" : ""}.`, "Se estiver tudo certo, ele volta para o próximo Pix.", "Se houver desconto, você recebe o motivo e pode contestar."],
  contestado: ["A equipe lê o que você contou junto com o registro da missão.", "O valor continua fora do Pix até a resposta.", "Se você tiver razão, ele volta para o próximo Pix."],
  liberado: ["A análise terminou e o valor voltou para o próximo Pix.", ...(advance ? ["Ele já pode ser antecipado, se a loja confirmou as horas."] : [])],
  descontado: ["A equipe conferiu a missão e tirou uma parte do valor. O motivo está acima.", "O restante foi para o próximo Pix.", "Não concorda? Depois que esse Pix sair, conteste o valor no Extrato."],
});
const LEAST = 10; // letras para a contestação dizer alguma coisa

export function HoldCard({ off, holds, onOpen }) {
  const list = holds.filter(isHeld);
  if (!list.length) return null;
  return (
    <section className={styles.card} aria-label="Valores retidos">
      {list.map((h) => (
        <div key={h.id} className={styles.one}>
          <span className={styles.mark}><Icon name="lock" size={26} /></span>
          <div>
            <h2><Money value={h.value} /> em análise</h2>
            <p>{role(h.role).name}, {h.place}, {dayShort(h.date).toLowerCase()}. {h.reason}</p>
            <p>{h.stage === "contestado" ? "Sua contestação foi registrada." : "Este valor fica fora do próximo Pix até a análise terminar."}</p>
          </div>
          <Button variant="secondary" onClick={() => onOpen(h.id)}>{h.stage === "contestado" ? "Acompanhar" : off ? "Ver motivo" : "Ver e contestar"}</Button>
        </div>
      ))}
    </section>
  );
}

export function HoldList({ holds, onOpen }) {
  if (!holds.length) return null;
  return (
    <section className={styles.block}>
      <h2>{holds.some(isHeld) ? "Retidos para análise" : "Análises que terminaram"}</h2>
      <List>
        {holds.map((h) => (
          <li key={h.id}><button type="button" onClick={() => onOpen(h.id)}>
            <span className={part.art}><RoleArt role={h.role} /></span>
            <span className={part.name}><strong>{role(h.role).name}</strong><span>{STAGE[h.stage] ?? STAGE.analise}. {sentence(h.reason)} {isHeld(h) ? "Retido" : "Terminou"} em {shortDate(isHeld(h) ? h.on : h.freed || h.on)}.</span></span>
            <b><Money value={h.value} /></b><Icon name="next" size={18} />
          </button></li>
        ))}
      </List>
    </section>
  );
}

/** Explica a regra para quem nunca teve um valor retido e deixa experimentar. */
export function HoldHelp({ holds, items, next }) {
  if (holds.some(isHeld)) return null;
  const first = next.items[0]; // é este que a demonstração retém
  const can = !LIVE && first && items.some((i) => i.key === `${first.date}-${first.role}-${first.place}`);
  return (
    <>
      <p>Se algo no registro da missão não bater, o valor pode ficar em análise. Você vê o motivo e pode contestar.</p>
      {can && <Button full variant="quiet" onClick={() => { demoHold(); window.scrollTo({ top: 0 }); notify("Um valor ficou em análise."); }}>Simular valor retido</Button>}
    </>
  );
}

export function HoldSheet({ off, hold, advance, onClose }) {
  const id = useId();
  const [text, setText] = useState("");
  const { limites } = useConfig();
  const ready = text.trim().length >= LEAST;
  const { run, status, problem } = useAction();
  const send = async () => {
    if (!ready) return notify(`Escreva pelo menos ${LEAST} letras.`);
    if (await run(() => act("appealHold", appealHold, hold.id, text.trim()))) notify("Contestação registrada.");
  };
  return (
    <Sheet title="Valor retido" onClose={onClose}>
      <div className={styles.head}><p className={styles.value}><Money value={hold.value} /></p><p className={styles.state}><BrandMark key={hold.stage} state={isHeld(hold) ? "loading" : "join"} />{STAGE[hold.stage] ?? STAGE.analise}</p></div>
      <dl className={styles.facts}>
        <div><dt>Missão</dt><dd>{role(hold.role).name}, {hold.place}</dd></div>
        <div><dt>Dia da missão</dt><dd>{dayName(hold.date)}</dd></div>
        <div><dt>Motivo</dt><dd>{hold.reason}</dd></div>
        <div><dt>Retido em</dt><dd>{dayName(hold.on)}</dd></div>
        {hold.freed && <div><dt>Terminou em</dt><dd>{dayName(hold.freed)}</dd></div>}
        {hold.discount > 0 && <div><dt>Desconto</dt><dd><Money value={hold.discount} /></dd></div>}
      </dl>
      <section className={styles.next}><h3>{isHeld(hold) ? "O que acontece agora" : "Como terminou"}</h3><ul>{(NEXT(advance)[hold.stage] ?? NEXT(advance).analise).map((t) => <li key={t}>{t}</li>)}</ul></section>
      {hold.stage === "analise" && off && <p className={styles.soft}>Com a conta desativada, a contestação é com o suporte.</p>}
      {hold.stage === "analise" && !off && (
        <form className={styles.form} onSubmit={(e) => { e.preventDefault(); send(); }}>
          <label htmlFor={id}>Não concorda? Conte o que aconteceu</label>
          <textarea id={id} rows={4} maxLength={limites.contestacaoDoGanho} value={text} onChange={(e) => setText(e.target.value)} />
          <Problem problem={problem} onRetry={send} />
          <Button full type="submit" status={status} aria-disabled={!ready}>Contestar</Button>
        </form>
      )}
      {hold.text && <section className={styles.next}><h3>O que você contou</h3><p>{hold.text}</p></section>}
      {!LIVE && isHeld(hold) && (
        <div className={styles.demo}>
          <p>Demonstração: ninguém recebe a contestação ainda, e o prazo da análise será definido.</p>
          <Button full variant="quiet" onClick={() => { releaseHold(hold.id); notify("Valor liberado para o próximo Pix."); }}>Simular liberação</Button>
        </div>
      )}
    </Sheet>
  );
}
