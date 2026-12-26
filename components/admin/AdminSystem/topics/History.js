"use client";
/** Histórico: cada mudança em uma frase, com quem, quando e por quê. Dá para voltar, e a volta também fica aqui. */
import { useState } from "react";
import Icon from "@/components/atoms/Icon/Icon";
import Paged from "@/components/molecules/Paged/Paged";
import SearchField, { has } from "@/components/molecules/Search/Search";
import Sheet from "@/components/molecules/Sheet/Sheet";
import { Blank, Card, Decide, Part, REASONS } from "@/components/admin/Kit";
import kit from "@/components/admin/Kit/Adjust.module.css";
import useSettings from "@/hooks/useSettings";
import { timeline } from "@/lib/admin/changes";
import { act } from "@/services/act";
import { contentHistory, publishContent, useContent } from "@/services/admin/conteudos";
import { record } from "@/services/admin/store";
import { publishRules, rulesHistory, useRules } from "@/services/rules";
import styles from "./System.module.css";

const when = (d) => new Date(d).toLocaleString("pt-BR", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }), FEW = 4;
const Change = ({ c, back }) => { const [from, to] = back ? [c.to, c.from] : [c.from, c.to]; return <li><strong>{c.name}</strong><span>{from}<Icon name="arrow" size={18} /><span className="sr-only"> passou a ser </span><b>{to}</b></span></li>; };
export default function History() {
  const { version, values } = useRules(), content = useContent(), [{ nome }] = useSettings(), [query, setQuery] = useState(""), [open, setOpen] = useState(null);
  const all = timeline(rulesHistory(), contentHistory(), values, content.value), shown = all.filter((v) => has(`${v.por} ${v.motivo} ${v.items.map((c) => `${c.name} ${c.to}`).join(" ")}`, query));
  const undo = async ({ text, senha }) => {
    const reason = `Voltou ao que era antes. ${text}`;
    if (open.rules) await act("publishRules", publishRules, { base: version, values: open.rules, reason, password: senha, by: nome }); else await act("publishContent", publishContent, { base: content.version, values: open.content, reason, password: senha, by: nome });
    record(open.rules ? "regras" : "conteudos", open.rules ? "regras.publicar" : "conteudos.publicar", open.items.map((c) => ({ id: c.id, nome: c.name, detalhe: { de: c.to, para: c.from, motivo: reason } })));
  };
  if (!all.length) return <Blank done>Nada mudou até agora. Cada mudança em Sistema aparece aqui, com quem fez, quando e por quê.</Blank>;
  return (
    <div className={kit.topic}>
      <Card>
        {all.length > 5 && <div className={styles.search}><SearchField inside label="Buscar por nome, motivo ou ajuste" value={query} onChange={setQuery} /></div>}
        <Paged items={shown} size={10} label="Páginas do histórico" reset={query}>{(slice) => <ul>{slice.map((v) => (
          <li key={v.id} className={styles.version}>
            <header><span>{v.por}</span><time dateTime={v.em}>{when(v.em)}</time></header>
            <ul className={kit.changes}>{v.items.slice(0, FEW).map((c) => <Change key={c.id} c={c} />)}</ul>
            {v.items.length > FEW && <p className={styles.say}>E mais {v.items.length - FEW}.</p>}
            <p className={styles.say}>Motivo: {v.motivo}</p>
            {v.rules || v.content ? <button type="button" className={styles.link} aria-label={`Voltar ao que era antes: ${v.items[0]?.name}`} onClick={() => setOpen(v)}><Icon name="turn" size={18} />Voltar ao que era antes</button> : null}
          </li>
        ))}</ul>}</Paged>
        {!shown.length && <p className={styles.say}>Nada com “{query.trim()}”. Tente outra palavra.</p>}
      </Card>
      {open && <Sheet title="Voltar ao que era antes" onClose={() => setOpen(null)}>{(close) => (
        <Decide ask="Por que voltar?" reasons={REASONS} password={open.password} action="Voltar ao de antes" done="Pronto. Já está valendo." onDone={close} onRun={undo} after={["Vale a partir de agora.", "O que foi feito nesse meio-tempo continua como estava.", "A volta também fica no histórico."]}>
          <Part title="O que volta"><ul className={kit.changes}>{open.items.map((c) => <Change key={c.id} c={c} back />)}</ul></Part>
        </Decide>
      )}</Sheet>}
    </div>
  );
}
