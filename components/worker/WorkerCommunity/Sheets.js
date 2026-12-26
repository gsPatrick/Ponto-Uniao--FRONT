"use client";
/** O perfil de alguém e o que dá para fazer com uma mensagem: apagar, denunciar, bloquear e pedir para olhar de novo. */
import { useState } from "react";
import Avatar from "@/components/atoms/Avatar/Avatar";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import Problem from "@/components/app/Problem/Problem";
import Sheet from "@/components/molecules/Sheet/Sheet";
import useAction from "@/hooks/useAction";
import { ago, pointsText, wrongText } from "@/lib/community";
import { notify } from "@/lib/notify";
import { act } from "@/services/act";
import { appeal, block, erase, leaveThere, report } from "@/services/community";
import { Text } from "./Forms";
import styles from "./Talk.module.css";

const LIST = 5; // publicações da pessoa na folha
export function PersonSheet({ person: p, posts, names, onPost, onReport, onBlock, onClose }) {
  return (
    <Sheet title={p.eu ? "Como os outros veem" : "Perfil"} onClose={onClose}>
      <div className={styles.card}><Avatar name={p.nome} src={p.foto} /><h3>{p.nome}</h3>{p.pontos > 0 && <p className={styles.sum}><BrandMark />{pointsText(p.pontos)} da Comunidade</p>}{p.lugar && <p>{p.lugar}</p>}{p.apresentacao && <p>{p.apresentacao}</p>}</div>
      {p.funcoes.length > 0 && <div className={styles.group}><h3>Já trabalhou como</h3><ul className={styles.tags}>{p.funcoes.map((f) => <li key={f}>{f}</li>)}</ul></div>}
      {p.conquistas.length > 0 && <div className={styles.group}><h3>Conquistas</h3><ul className={styles.tags}>{p.conquistas.map((f) => <li key={f}>{f}</li>)}</ul></div>}
      <div className={styles.group}>
        <h3>Publicações</h3>
        {posts.length ? <ul className={styles.brief}>{posts.slice(0, LIST).map((x) => <li key={x.id}><button type="button" onClick={() => onPost(x.id)}><span className={styles.clip}>{x.texto}</span><small>{[ago(x.em), names[x.assunto]].filter(Boolean).join(", ")}</small></button></li>)}</ul> : <p className={styles.note}>Nenhuma publicação ainda.</p>}
      </div>
      {!p.eu && <div className={styles.links}><button type="button" onClick={onReport}>Denunciar perfil</button><button type="button" onClick={onBlock}>Bloquear</button></div>}
    </Sheet>
  );
}
/** only: veio do perfil, e a única escolha é bloquear. */
export function MoreSheet({ item, only, onErase, onReport, onClose }) {
  const stop = useAction(), who = item.autor;
  const go = async (close) => { if (await stop.run(() => act("blockPerson", block, who.id, true))) { notify(`Você bloqueou ${who.nome}.`); close(); } };
  return (
    <Sheet title={only ? `Bloquear ${who.nome}?` : "Opções"} onClose={onClose}>
      {(close) => who.eu ? <Button variant="quiet" full onClick={onErase}>Apagar</Button> : (
        <div className={styles.form}>
          {!only && <Button variant="quiet" full onClick={onReport}>Denunciar</Button>}
          <Button variant={only ? "primary" : "quiet"} full status={stop.status} onClick={() => go(close)}>Bloquear {who.nome}</Button>
          <p className={styles.note}>Vocês deixam de ver o que o outro escreve. {who.nome} não recebe aviso, e dá para desfazer.</p>
          <Problem problem={stop.problem} onRetry={() => go(close)} />
        </div>
      )}
    </Sheet>
  );
}
export function ReportSheet({ item, motives, onClose }) {
  const [why, setWhy] = useState(""), [text, setText] = useState(""), [miss, setMiss] = useState(false);
  const send = useAction();
  const go = async (close) => {
    if (!why) return setMiss(true);
    if (await send.run(() => act("reportPost", report, { id: item.id, motivo: why, texto: text }))) { notify("Denúncia enviada. A equipe vai olhar."); close(); }
  };
  return (
    <Sheet title={item.person ? "Denunciar perfil" : "Denunciar"} onClose={onClose}>
      {(close) => (
        <form className={styles.form} onSubmit={(e) => { e.preventDefault(); go(close); }}>
          <fieldset className={styles.pick}><legend>O que aconteceu?</legend>{motives.map(([id, name]) => <label key={id}><input type="radio" name="motivo" value={id} checked={why === id} onChange={() => { setWhy(id); setMiss(false); }} /><span>{name}</span></label>)}</fieldset>
          {miss && <p role="alert" className={styles.bad}>Escolha o motivo.</p>}
          <Text label="Quer contar mais?" rows={3} max={400} value={text} hint="Só a equipe lê." onChange={setText} />
          <p className={styles.note}>A outra pessoa não fica sabendo quem denunciou.</p>
          <Problem problem={send.problem} onRetry={() => go(close)} />
          <Button type="submit" status={send.status} full aria-disabled={text.trim().length > 400}>Enviar denúncia</Button>
        </form>
      )}
    </Sheet>
  );
}
function Confirm({ title, text, name, run, args, label, done, onClose }) {
  const go = useAction();
  const yes = async (close) => { if (await go.run(() => act(name, run, ...args))) { notify(done); close(); } };
  return (
    <Sheet title={title} onClose={onClose}>
      {(close) => <div className={styles.form}><p>{text}</p><Problem problem={go.problem} onRetry={() => yes(close)} /><Button status={go.status} full onClick={() => yes(close)}>{label}</Button><Button variant="quiet" full onClick={close}>Voltar</Button></div>}
    </Sheet>
  );
}
export const EraseSheet = ({ item, onClose }) => <Confirm title={item.pai ? "Apagar o comentário?" : "Apagar a publicação?"} text={item.pai ? "Ele some para todo mundo. Não dá para desfazer." : "Ela some para todo mundo, com os comentários e a foto. Não dá para desfazer."} name="erasePost" run={erase} args={[item.id]} label="Apagar" done="Apagado." onClose={onClose} />;
export const LeaveSheet = ({ onClose }) => <Confirm title="Sair da Comunidade?" text="Seu perfil, suas publicações e seus comentários ficam escondidos. Se voltar, aparecem de novo. Para tirar de vez, apague cada um antes de sair." name="leaveCommunity" run={leaveThere} args={[]} label="Sair" done="Você saiu da Comunidade." onClose={onClose} />;
export function AppealSheet({ item, onClose }) {
  const [text, setText] = useState(""), [wrong, setWrong] = useState("");
  const send = useAction();
  const go = async (close) => { const bad = wrongText(text, 400, 10); setWrong(bad); if (!bad && (await send.run(() => act("appealPost", appeal, item.id, text)))) { notify("Pedido enviado. A equipe vai olhar de novo."); close(); } };
  return (
    <Sheet title="Pedir para olhar de novo" onClose={onClose}>
      {(close) => (
        <form className={styles.form} onSubmit={(e) => { e.preventDefault(); go(close); }}>
          <p className={styles.quote}>{item.texto}</p>
          <Text label="Por que ela pode voltar?" rows={4} max={400} value={text} wrong={wrong} hint="Dá para pedir uma vez." onChange={(v) => { setText(v); setWrong(""); }} />
          <Problem problem={send.problem} onRetry={() => go(close)} />
          <Button type="submit" status={send.status} full>Enviar</Button>
        </form>
      )}
    </Sheet>
  );
}
export function BlockedSheet({ people, onClose }) {
  const go = useAction();
  return (
    <Sheet title="Pessoas bloqueadas" onClose={onClose}>
      {people.length ? <ul className={styles.blocked}>{people.map((p) => <li key={p.id}><strong>{p.nome}</strong><button type="button" onClick={async () => { if (await go.run(() => act("blockPerson", block, p.id, false))) notify(`Você desbloqueou ${p.nome}.`); }}>Desbloquear</button></li>)}</ul> : <p>Você não bloqueou ninguém.</p>}
      <Problem problem={go.problem} />
    </Sheet>
  );
}
