"use client";
/** Comunidade: quem publica, o que passa pela equipe antes, os limites e os combinados. */
import { useState } from "react";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import { Amount, Card, Choice, Phrase, SaveBar, Setting, Toggle } from "@/components/admin/Kit";
import kit from "@/components/admin/Kit/Adjust.module.css";
import useContentDraft from "@/hooks/useContentDraft";
import { COMMUNITY_LISTS } from "@/lib/admin/content";
import { useRules } from "@/services/rules";
import Tips from "./Tips";
import ItemsSheet, { OpenRows, sayOn } from "./ItemsSheet";
import styles from "./System.module.css";

const CAN = [["publicar", "Publica"], ["ler", "Só lê"], ["nada", "Não entra"]], MOST = 8;
export default function Community() {
  const draft = useContentDraft("comunidade"), { values: { COMMUNITY } } = useRules(), [open, setOpen] = useState(null), now = draft.value("comunidade"), list = COMMUNITY_LISTS.find(([id]) => id === open);
  const put = (patch) => draft.set("comunidade", { ...now, ...patch }), limit = (k, v) => put({ limites: { ...now.limites, [k]: v } }), rule = { max: 400, neutral: true, ...draft.extra };
  const row = (k, name, text, example) => <Setting key={k} name={name} text={text} example={example}><Toggle label={name} value={now[k]} onChange={(v) => put({ [k]: v })} /></Setting>;
  const size = (k, name, unit, max, step, text) => <Setting key={k} name={name} text={text}><Amount label={name} value={now.limites[k]} unit={unit} min={step} max={max} step={step} onChange={(v) => limit(k, v)} /></Setting>;
  return (
    <div className={kit.topic}>
      {!COMMUNITY && <Card title="A Comunidade está desligada" text="Você já pode deixar tudo pronto. Para ela aparecer, ligue em Partes ligadas e desligadas." />}
      <Card title="Antes de aparecer">
        {row("publicacaoPassaAntes", "Ler a publicação antes", "Ligado, ela só aparece depois que você deixar.", now.publicacaoPassaAntes ? "A pessoa publica, você lê e decide." : "Aparece na hora. Você só vê se alguém denunciar.")}
        {row("comentarioPassaAntes", "Ler o comentário antes", "Ligado, cada comentário espera você.")}
        {row("comFoto", "Publicar com foto", "Desligado, só dá para publicar texto.")}
        <Setting name="Missões feitas para publicar" text="Evita conta criada só para fazer propaganda." example={now.missoesParaPublicar ? "Antes disso, a pessoa só lê." : "Qualquer pessoa aprovada publica."}><Amount label="Missões feitas para publicar" value={now.missoesParaPublicar} unit="missões" min={0} max={50} zero="Nenhuma" onChange={(v) => put({ missoesParaPublicar: v })} /></Setting>
      </Card>
      <Card title="Quem pode">{[["suspensa", "Quem está suspenso por falta"], ["verificacao", "Quem está em verificação"], ["desativada", "Quem desativou a conta"]].map(([k, name]) => <Setting key={k} wide name={name}><Choice label={name} options={CAN} value={now[k]} onChange={(v) => put({ [k]: v })} /></Setting>)}</Card>
      <Card title="Limites">{size("publicacoesPorDia", "Publicações por dia", "", 50, 1, "De cada pessoa.")}{size("comentariosPorDia", "Comentários por dia", "", 500, 5, "De cada pessoa.")}{size("publicacao", "Tamanho da publicação", "letras", 2000, 50)}{size("comentario", "Tamanho do comentário", "letras", 1000, 50)}</Card>
      <Card title="Assuntos e denúncias"><OpenRows label="Listas da Comunidade" rows={COMMUNITY_LISTS.map(([id, name]) => ({ id, name, text: sayOn(draft.value(id)), edited: draft.touched(id) }))} onOpen={setOpen} /></Card>
      <Card title="O que a pessoa lê antes de participar" text="Toque em uma frase para mudar.">
        <Phrase label="Aviso" caption="Aviso" value={now.aviso} rules={rule} onChange={(aviso) => put({ aviso })} />
        {now.combinado.map((t, i) => <div key={i} className={styles.follow}><Phrase label={`Combinado ${i + 1}`} caption={`Combinado ${i + 1}`} value={t} rules={rule} onChange={(v) => put({ combinado: now.combinado.map((x, k) => (k === i ? v : x)) })} />{now.combinado.length > 1 && <button type="button" className={kit.out} aria-label={`Tirar o combinado ${i + 1}`} onClick={() => put({ combinado: now.combinado.filter((_, k) => k !== i) })}><Icon name="close" size={20} /></button>}</div>)}
        {now.combinado.length < MOST && <Button variant="secondary" onClick={() => put({ combinado: [...now.combinado, "Escreva aqui o novo combinado."] })}><Icon name="plus" />Pôr mais um combinado</Button>}
      </Card>
      <Tips draft={draft} />
      <SaveBar {...draft.bar} />
      {list && <ItemsSheet title={list[1]} about="Aparece na Comunidade." items={draft.value(open)} nameRules={draft.extra} onChange={(v) => draft.set(open, v)} onClose={() => setOpen(null)} />}
    </div>
  );
}
